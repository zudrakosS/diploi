from django import forms
from core.models import User, Department


class LoginForm(forms.Form):
    email = forms.EmailField(
        label="Email",
        widget=forms.EmailInput(attrs={"placeholder": "admin@web2a.ru", "class": "form-input"}),
    )
    password = forms.CharField(
        label="Пароль",
        widget=forms.PasswordInput(attrs={"placeholder": "••••••••", "class": "form-input"}),
    )


class RegisterForm(forms.Form):
    full_name = forms.CharField(
        label="Полное имя",
        max_length=255,
        widget=forms.TextInput(attrs={"placeholder": "Иван Иванов", "class": "form-input"}),
    )
    email = forms.EmailField(
        label="Email",
        widget=forms.EmailInput(attrs={"placeholder": "ivan@web2a.ru", "class": "form-input"}),
    )
    password = forms.CharField(
        label="Пароль",
        min_length=6,
        widget=forms.PasswordInput(attrs={"placeholder": "Минимум 6 символов", "class": "form-input"}),
    )
    password2 = forms.CharField(
        label="Повторите пароль",
        widget=forms.PasswordInput(attrs={"placeholder": "••••••••", "class": "form-input"}),
    )

    def clean_email(self):
        email = self.cleaned_data["email"]
        if User.objects.filter(email=email).exists():
            raise forms.ValidationError("Пользователь с таким email уже существует")
        return email

    def clean(self):
        cleaned = super().clean()
        if cleaned.get("password") != cleaned.get("password2"):
            raise forms.ValidationError("Пароли не совпадают")
        return cleaned


class ReportForm(forms.Form):
    title = forms.CharField(
        label="Заголовок",
        max_length=500,
        widget=forms.TextInput(attrs={"placeholder": "Название отчёта", "class": "form-input"}),
    )
    content = forms.CharField(
        label="Содержание",
        widget=forms.Textarea(attrs={"placeholder": "Текст отчёта...", "class": "form-input", "rows": "6"}),
    )


class CommentForm(forms.Form):
    content = forms.CharField(
        label="",
        widget=forms.Textarea(attrs={"placeholder": "Напишите комментарий...", "class": "form-input", "rows": "3"}),
    )


class ProfileForm(forms.Form):
    full_name = forms.CharField(
        label="Полное имя",
        max_length=255,
        widget=forms.TextInput(attrs={"class": "form-input"}),
    )
