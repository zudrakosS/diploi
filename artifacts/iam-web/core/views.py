from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse, HttpResponseForbidden
from django.views.decorators.http import require_http_methods, require_POST
from django.utils import timezone
from django.db.models import Q, Count
from django.core.paginator import Paginator

from core.models import User, Department, Report, Comment, ActionLog, make_password_hash
from core.forms import LoginForm, RegisterForm, ReportForm, CommentForm, ProfileForm
from core.utils import log_action, login_required, admin_required


# ── AUTH ──────────────────────────────────────────────────────────────────────

def login_view(request):
    if request.iam_user:
        return redirect("/")
    error = None
    form = LoginForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        email = form.cleaned_data["email"]
        password = form.cleaned_data["password"]
        try:
            user = User.objects.get(email=email)
            if user.check_password(password):
                request.session["user_id"] = user.id
                request.session.save()
                user.last_login = timezone.now()
                user.status = "online"
                user.save(update_fields=["last_login", "status"])
                log_action(user, "Вход в систему", request)
                sid = request.session.session_key
                return redirect(f"/?_sid={sid}")
            else:
                error = "Неверный email или пароль"
        except User.DoesNotExist:
            error = "Неверный email или пароль"
    return render(request, "login.html", {"form": form, "error": error})


def logout_view(request):
    if request.iam_user:
        user = request.iam_user
        user.status = "offline"
        user.save(update_fields=["status"])
        log_action(user, "Выход из системы", request)
    request.session.flush()
    return redirect("/login/")


def register_view(request):
    if request.iam_user:
        return redirect("/")
    error = None
    form = RegisterForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        user = User(
            email=form.cleaned_data["email"],
            full_name=form.cleaned_data["full_name"],
        )
        user.set_password(form.cleaned_data["password"])
        user.save()
        request.session["user_id"] = user.id
        request.session.save()
        user.last_login = timezone.now()
        user.status = "online"
        user.save(update_fields=["last_login", "status"])
        log_action(user, "Регистрация в системе", request)
        sid = request.session.session_key
        return redirect(f"/?_sid={sid}")
    elif request.method == "POST":
        errors = []
        for field_errors in form.errors.values():
            errors.extend(field_errors)
        error = "; ".join(errors)
    return render(request, "register.html", {"form": form, "error": error})


# ── DASHBOARD ─────────────────────────────────────────────────────────────────

@login_required
def dashboard_view(request):
    from datetime import timedelta
    now = timezone.now()
    week_ago = now - timedelta(days=7)

    total_users = User.objects.count()
    online_users = User.objects.filter(status="online").count()
    offline_users = total_users - online_users
    total_departments = Department.objects.count()
    total_reports = Report.objects.count()
    recent_reports = Report.objects.filter(created_at__gte=week_ago).count()
    admin_count = User.objects.filter(role="admin").count()
    manager_count = User.objects.filter(role="manager").count()
    employee_count = User.objects.filter(role="employee").count()
    recent_logs = ActionLog.objects.select_related("user").order_by("-created_at")[:10]

    ctx = {
        "total_users": total_users,
        "online_users": online_users,
        "offline_users": offline_users,
        "total_departments": total_departments,
        "total_reports": total_reports,
        "recent_reports": recent_reports,
        "admin_count": admin_count,
        "manager_count": manager_count,
        "employee_count": employee_count,
        "recent_logs": recent_logs,
    }
    return render(request, "dashboard.html", ctx)


# ── EMPLOYEES ─────────────────────────────────────────────────────────────────

@login_required
def employees_view(request):
    qs = User.objects.select_related("department").order_by("full_name")
    search = request.GET.get("search", "").strip()
    role = request.GET.get("role", "")
    status = request.GET.get("status", "")
    dept_id = request.GET.get("dept", "")

    if search:
        qs = qs.filter(Q(full_name__icontains=search) | Q(email__icontains=search))
    if role:
        qs = qs.filter(role=role)
    if status:
        qs = qs.filter(status=status)
    if dept_id:
        qs = qs.filter(department_id=dept_id)

    departments = Department.objects.all()
    success_msg = request.session.pop("success_msg", None)
    error_msg = request.session.pop("error_msg", None)

    return render(request, "employees.html", {
        "users": qs,
        "departments": departments,
        "search": search,
        "role_filter": role,
        "status_filter": status,
        "dept_filter": dept_id,
        "success_msg": success_msg,
        "error_msg": error_msg,
    })


@login_required
@require_POST
def employee_update_view(request, user_id):
    if not request.iam_user.is_admin:
        return HttpResponseForbidden()
    user = get_object_or_404(User, id=user_id)
    new_role = request.POST.get("role")
    new_dept = request.POST.get("department_id")

    if new_role and new_role in ["admin", "manager", "employee"]:
        old_role = user.role
        user.role = new_role
        user.save(update_fields=["role"])
        log_action(request.iam_user, f"Изменена роль пользователя {user.full_name}: {old_role} → {new_role}", request)
        request.session["success_msg"] = f"Роль «{user.full_name}» обновлена"

    if new_dept is not None:
        if new_dept == "":
            user.department = None
        else:
            try:
                user.department = Department.objects.get(id=int(new_dept))
            except (Department.DoesNotExist, ValueError):
                user.department = None
        user.save(update_fields=["department"])
        log_action(request.iam_user, f"Изменён отдел пользователя {user.full_name}", request)
        request.session["success_msg"] = f"Отдел «{user.full_name}» обновлён"

    return redirect(f"/employees/?search={request.GET.get('search','')}&role={request.GET.get('role','')}&status={request.GET.get('status','')}&dept={request.GET.get('dept','')}")


@login_required
@require_POST
def employee_delete_view(request, user_id):
    if not request.iam_user.is_admin:
        return HttpResponseForbidden()
    if user_id == request.iam_user.id:
        request.session["error_msg"] = "Нельзя удалить собственный аккаунт"
        return redirect("/employees/")
    user = get_object_or_404(User, id=user_id)
    name = user.full_name
    user.delete()
    log_action(request.iam_user, f"Удалён пользователь: {name}", request)
    request.session["success_msg"] = f"Сотрудник «{name}» удалён"
    return redirect("/employees/")


# ── REPORTS ───────────────────────────────────────────────────────────────────

@login_required
def reports_view(request):
    search = request.GET.get("search", "").strip()
    qs = Report.objects.select_related("author").annotate(num_comments=Count("comments"))
    if search:
        qs = qs.filter(Q(title__icontains=search) | Q(content__icontains=search))
    form = ReportForm()
    success_msg = request.session.pop("success_msg", None)
    return render(request, "reports.html", {
        "reports": qs,
        "form": form,
        "search": search,
        "success_msg": success_msg,
    })


@login_required
@require_POST
def report_create_view(request):
    form = ReportForm(request.POST)
    if form.is_valid():
        report = Report.objects.create(
            title=form.cleaned_data["title"],
            content=form.cleaned_data["content"],
            author=request.iam_user,
        )
        log_action(request.iam_user, f"Создан отчёт: «{report.title}»", request)
        request.session["success_msg"] = "Отчёт создан"
        return redirect(f"/reports/{report.id}/")
    return redirect("/reports/")


@login_required
def report_detail_view(request, report_id):
    report = get_object_or_404(Report.objects.select_related("author"), id=report_id)
    comments = Comment.objects.select_related("author").filter(report=report)
    comment_form = CommentForm()
    success_msg = request.session.pop("success_msg", None)
    return render(request, "report_detail.html", {
        "report": report,
        "comments": comments,
        "comment_form": comment_form,
        "success_msg": success_msg,
    })


@login_required
@require_POST
def comment_create_view(request, report_id):
    report = get_object_or_404(Report, id=report_id)
    form = CommentForm(request.POST)
    if form.is_valid():
        Comment.objects.create(
            report=report,
            author=request.iam_user,
            content=form.cleaned_data["content"],
        )
        log_action(request.iam_user, f"Добавлен комментарий к отчёту «{report.title}»", request)
    return redirect(f"/reports/{report_id}/")


@login_required
@require_POST
def comment_delete_view(request, comment_id):
    if not request.iam_user.is_admin:
        return HttpResponseForbidden()
    comment = get_object_or_404(Comment, id=comment_id)
    report_id = comment.report_id
    log_action(request.iam_user, f"Удалён комментарий из отчёта «{comment.report.title}»", request)
    comment.delete()
    return redirect(f"/reports/{report_id}/")


@login_required
@require_POST
def report_delete_view(request, report_id):
    if not request.iam_user.is_admin:
        return HttpResponseForbidden()
    report = get_object_or_404(Report, id=report_id)
    title = report.title
    log_action(request.iam_user, f"Удалён отчёт: «{title}»", request)
    report.delete()
    request.session["success_msg"] = f"Отчёт «{title}» удалён"
    return redirect("/reports/")


# ── LOGS ──────────────────────────────────────────────────────────────────────

@login_required
def logs_view(request):
    search = request.GET.get("search", "").strip()
    qs = ActionLog.objects.select_related("user").order_by("-created_at")
    if search:
        qs = qs.filter(Q(user__full_name__icontains=search) | Q(action__icontains=search))

    paginator = Paginator(qs, 20)
    page_num = request.GET.get("page", 1)
    page_obj = paginator.get_page(page_num)

    return render(request, "logs.html", {
        "page_obj": page_obj,
        "total": paginator.count,
        "search": search,
    })


# ── PROFILE ───────────────────────────────────────────────────────────────────

@login_required
def profile_view(request):
    success_msg = request.session.pop("success_msg", None)
    form = ProfileForm(initial={"full_name": request.iam_user.full_name})
    return render(request, "profile.html", {"form": form, "success_msg": success_msg})


@login_required
@require_POST
def profile_update_view(request):
    form = ProfileForm(request.POST)
    if form.is_valid():
        user = request.iam_user
        old_name = user.full_name
        user.full_name = form.cleaned_data["full_name"]
        user.save(update_fields=["full_name"])
        log_action(user, f"Изменено имя профиля: {old_name} → {user.full_name}", request)
        request.session["success_msg"] = "Имя обновлено"
    return redirect("/profile/")
