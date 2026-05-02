def current_user(request):
    return {"iam_user": getattr(request, "iam_user", None)}
