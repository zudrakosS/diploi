from core.models import ActionLog


def log_action(user, action, request=None, details=None):
    ip = None
    if request:
        x_forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")
        ip = x_forwarded_for.split(",")[0].strip() if x_forwarded_for else request.META.get("REMOTE_ADDR")
    ActionLog.objects.create(user=user, action=action, details=details, ip=ip)


def login_required(view_func):
    from functools import wraps
    from django.shortcuts import redirect

    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.iam_user:
            return redirect("/login/")
        return view_func(request, *args, **kwargs)

    return wrapper


def admin_required(view_func):
    from functools import wraps
    from django.shortcuts import redirect
    from django.http import HttpResponseForbidden

    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.iam_user:
            return redirect("/login/")
        if not request.iam_user.is_admin:
            return HttpResponseForbidden("Нет доступа")
        return view_func(request, *args, **kwargs)

    return wrapper
