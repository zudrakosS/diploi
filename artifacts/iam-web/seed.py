import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'iam_project.settings')
django.setup()

from core.models import Department, User, Report, Comment, ActionLog, make_password_hash
from django.utils import timezone
from datetime import timedelta
import random

print("Seeding database...")

# Departments
dept_data = [
    ("ИТ-отдел", "Информационные технологии и разработка"),
    ("Отдел продаж", "Продажи и работа с клиентами"),
    ("HR-отдел", "Управление персоналом"),
    ("Бухгалтерия", "Финансовый учёт и отчётность"),
    ("Маркетинг", "Маркетинг и реклама"),
]
depts = []
for name, desc in dept_data:
    d, _ = Department.objects.get_or_create(name=name, defaults={"description": desc})
    depts.append(d)
print(f"  Departments: {len(depts)}")

# Users
users_data = [
    ("Александр Иванов", "admin@web2a.ru", "admin123", "admin", 0),
    ("Мария Петрова", "m.petrova@web2a.ru", "password123", "manager", 1),
    ("Дмитрий Сидоров", "d.sidorov@web2a.ru", "password123", "employee", 0),
    ("Елена Козлова", "e.kozlova@web2a.ru", "password123", "manager", 2),
    ("Сергей Новиков", "s.novikov@web2a.ru", "password123", "employee", 3),
    ("Анна Морозова", "a.morozova@web2a.ru", "password123", "employee", 4),
]
users = []
now = timezone.now()
for i, (name, email, pwd, role, dept_idx) in enumerate(users_data):
    u, created = User.objects.get_or_create(
        email=email,
        defaults={
            "full_name": name,
            "password_hash": make_password_hash(pwd),
            "role": role,
            "department": depts[dept_idx],
            "status": "online" if i == 0 else "offline",
            "last_login": now - timedelta(hours=random.randint(1, 72)),
            "last_action_at": now - timedelta(minutes=random.randint(10, 500)),
            "created_at": now - timedelta(days=random.randint(30, 365)),
        }
    )
    if not created:
        u.password_hash = make_password_hash(pwd)
        u.role = role
        u.department = depts[dept_idx]
        u.save()
    users.append(u)
print(f"  Users: {len(users)}")

# Reports
reports_data = [
    ("Отчёт по разработке Q1 2026", "В первом квартале 2026 года команда ИТ-отдела завершила реализацию модуля аутентификации, оптимизировала базу данных и запустила новый дашборд для мониторинга.", users[0]),
    ("Итоги продаж за апрель", "Отдел продаж выполнил план на 107%. Заключено 23 новых договора. Ключевые клиенты: ООО Строймаш, АО Тепловые сети.", users[1]),
    ("Анализ текучести кадров", "За первое полугодие текучесть составила 4.2%, что ниже среднеотраслевого показателя. Рекомендуется усилить программы удержания.", users[3]),
    ("Квартальный финансовый отчёт", "Выручка за квартал составила 12.4 млн руб. Рентабельность — 18%. Дебиторская задолженность снижена на 15%.", users[4]),
    ("Маркетинговая кампания: результаты", "Кампания в социальных сетях привлекла 340 новых лидов. CTR вырос на 22%. Бюджет освоен на 94%.", users[5]),
]
reports = []
for i, (title, content, author) in enumerate(reports_data):
    r, _ = Report.objects.get_or_create(
        title=title,
        defaults={
            "content": content,
            "author": author,
            "created_at": now - timedelta(days=i * 3 + 1),
        }
    )
    reports.append(r)
print(f"  Reports: {len(reports)}")

# Comments
comments_data = [
    (reports[0], users[1], "Хорошая работа! Дашборд действительно стал удобнее."),
    (reports[0], users[2], "Когда планируется выпуск следующего релиза?"),
    (reports[1], users[0], "Отличный результат! Предлагаю обсудить на планёрке."),
    (reports[2], users[0], "Рекомендации приняты. Запускаем программу менторства."),
    (reports[3], users[3], "Данные проверены, всё корректно."),
]
for report, author, content in comments_data:
    Comment.objects.get_or_create(
        report=report, author=author, content=content,
        defaults={"created_at": now - timedelta(hours=random.randint(1, 48))}
    )
print(f"  Comments: {len(comments_data)}")

# Action logs
logs_data = [
    (users[0], "Вход в систему", "192.168.1.1"),
    (users[0], "Изменена роль пользователя Дмитрий Сидоров: employee → employee", "192.168.1.1"),
    (users[1], "Вход в систему", "192.168.1.15"),
    (users[1], "Создан отчёт: «Итоги продаж за апрель»", "192.168.1.15"),
    (users[2], "Вход в систему", "192.168.1.22"),
    (users[3], "Вход в систему", "10.0.0.5"),
    (users[3], "Создан отчёт: «Анализ текучести кадров»", "10.0.0.5"),
    (users[4], "Вход в систему", "10.0.0.12"),
    (users[5], "Регистрация в системе", "10.0.0.8"),
    (users[5], "Создан отчёт: «Маркетинговая кампания: результаты»", "10.0.0.8"),
]
for i, (user, action, ip) in enumerate(logs_data):
    ActionLog.objects.get_or_create(
        user=user, action=action,
        defaults={
            "ip": ip,
            "created_at": now - timedelta(minutes=i * 15 + 5),
        }
    )
print(f"  Action logs: {len(logs_data)}")

print("Seeding complete!")
