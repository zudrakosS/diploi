from django.urls import path
from core import views

urlpatterns = [
    path("", views.dashboard_view, name="dashboard"),
    path("login/", views.login_view, name="login"),
    path("logout/", views.logout_view, name="logout"),
    path("register/", views.register_view, name="register"),
    path("employees/", views.employees_view, name="employees"),
    path("employees/<int:user_id>/update/", views.employee_update_view, name="employee_update"),
    path("employees/<int:user_id>/delete/", views.employee_delete_view, name="employee_delete"),
    path("reports/", views.reports_view, name="reports"),
    path("reports/create/", views.report_create_view, name="report_create"),
    path("reports/<int:report_id>/", views.report_detail_view, name="report_detail"),
    path("reports/<int:report_id>/delete/", views.report_delete_view, name="report_delete"),
    path("reports/<int:report_id>/comments/", views.comment_create_view, name="comment_create"),
    path("comments/<int:comment_id>/delete/", views.comment_delete_view, name="comment_delete"),
    path("logs/", views.logs_view, name="logs"),
    path("profile/", views.profile_view, name="profile"),
    path("profile/update/", views.profile_update_view, name="profile_update"),
]
