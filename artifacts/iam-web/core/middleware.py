class CurrentUserMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.iam_user = None
        user_id = request.session.get("user_id")
        if user_id:
            try:
                from core.models import User
                request.iam_user = User.objects.select_related("department").get(id=user_id)
            except Exception:
                request.session.flush()
        response = self.get_response(request)
        return response
