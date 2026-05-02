import hashlib
from django.db import models
from django.utils import timezone

HASH_SALT = "iam-web2a-2026"


def make_password_hash(password: str) -> str:
    return hashlib.sha256((HASH_SALT + password).encode()).hexdigest()


class Department(models.Model):
    name = models.CharField(max_length=255, verbose_name="Название")
    description = models.TextField(null=True, blank=True, verbose_name="Описание")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Отдел"
        verbose_name_plural = "Отделы"
        ordering = ["name"]

    def __str__(self):
        return self.name


class User(models.Model):
    ROLE_CHOICES = [
        ("admin", "Администратор"),
        ("manager", "Менеджер"),
        ("employee", "Сотрудник"),
    ]
    STATUS_CHOICES = [
        ("online", "Онлайн"),
        ("offline", "Офлайн"),
    ]

    email = models.EmailField(unique=True, verbose_name="Email")
    full_name = models.CharField(max_length=255, verbose_name="Полное имя")
    password_hash = models.CharField(max_length=255)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="employee", verbose_name="Роль")
    department = models.ForeignKey(
        Department, null=True, blank=True, on_delete=models.SET_NULL, verbose_name="Отдел"
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="offline", verbose_name="Статус")
    last_action_at = models.DateTimeField(null=True, blank=True)
    last_login = models.DateTimeField(null=True, blank=True)
    avatar_url = models.CharField(max_length=500, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Пользователь"
        verbose_name_plural = "Пользователи"
        ordering = ["full_name"]

    def __str__(self):
        return self.full_name

    @property
    def role_label(self):
        return dict(self.ROLE_CHOICES).get(self.role, self.role)

    @property
    def status_label(self):
        return dict(self.STATUS_CHOICES).get(self.status, self.status)

    @property
    def is_admin(self):
        return self.role == "admin"

    @property
    def is_manager(self):
        return self.role == "manager"

    @property
    def initials(self):
        parts = self.full_name.split()
        return "".join(p[0] for p in parts[:2]).upper()

    def check_password(self, raw_password: str) -> bool:
        return self.password_hash == make_password_hash(raw_password)

    def set_password(self, raw_password: str):
        self.password_hash = make_password_hash(raw_password)


class Report(models.Model):
    title = models.CharField(max_length=500, verbose_name="Заголовок")
    content = models.TextField(verbose_name="Содержание")
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name="reports", verbose_name="Автор")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Отчёт"
        verbose_name_plural = "Отчёты"
        ordering = ["-created_at"]

    def __str__(self):
        return self.title

    @property
    def comment_count(self):
        return self.comments.count()


class Comment(models.Model):
    report = models.ForeignKey(Report, on_delete=models.CASCADE, related_name="comments", verbose_name="Отчёт")
    author = models.ForeignKey(User, on_delete=models.CASCADE, verbose_name="Автор")
    content = models.TextField(verbose_name="Текст")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Комментарий"
        verbose_name_plural = "Комментарии"
        ordering = ["created_at"]

    def __str__(self):
        return f"Комментарий к «{self.report.title}»"


class ActionLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="logs", verbose_name="Пользователь")
    action = models.CharField(max_length=500, verbose_name="Действие")
    details = models.TextField(null=True, blank=True, verbose_name="Детали")
    ip = models.GenericIPAddressField(null=True, blank=True, verbose_name="IP-адрес")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Запись журнала"
        verbose_name_plural = "Журнал действий"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.full_name} — {self.action}"
