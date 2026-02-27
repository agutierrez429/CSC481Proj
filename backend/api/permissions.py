from rest_framework.permissions import BasePermission

class IsSelfProfileOrReadOnly(BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True
        return hasattr(request.user, "profile") and obj.id == request.user.profile.id
