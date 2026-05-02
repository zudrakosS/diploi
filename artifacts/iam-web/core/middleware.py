class CurrentUserMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.iam_user = None

        # Primary: session cookie
        user_id = request.session.get("user_id")

        # Fallback: token in GET param or custom header (for Replit proxy compatibility)
        if not user_id:
            token = request.GET.get("_sid") or request.META.get("HTTP_X_IAM_SESSION")
            if token:
                try:
                    from django.contrib.sessions.backends.db import SessionStore
                    store = SessionStore(session_key=token)
                    if store.exists(token):
                        user_id = store.get("user_id")
                        if user_id:
                            request.session["user_id"] = user_id
                except Exception:
                    pass

        if user_id:
            try:
                from core.models import User
                request.iam_user = User.objects.select_related("department").get(id=user_id)
            except Exception:
                request.session.flush()

        response = self.get_response(request)
        return response
