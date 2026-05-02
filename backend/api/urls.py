from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    register, google_auth, token_obtain, password_reset_request, me,
    delete_account, search, CommunityViewSet, ProfileViewSet, PostViewSet,
    ThreadViewSet, SkillAlertViewSet
)

from .views import (
    register, google_auth, token_obtain, password_reset_request, me,
    delete_account, search, CommunityViewSet, ProfileViewSet, PostViewSet,
    CommentViewSet, ThreadViewSet, SkillAlertViewSet
)

router = DefaultRouter()
router.register(r"communities", CommunityViewSet, basename="community")
router.register(r"profiles", ProfileViewSet, basename="profile")
router.register(r"posts", PostViewSet, basename="post")
router.register(r"threads", ThreadViewSet, basename="thread")
router.register(r"skill-alerts", SkillAlertViewSet, basename="skill-alert")

router.register(r"comments", CommentViewSet, basename="comment")

urlpatterns = [
    path("auth/register/", register),
    path("auth/google/", google_auth),
    path("auth/token/", token_obtain, name="token_obtain_pair"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("auth/password-reset/", password_reset_request),
    path("auth/me/", me),
    path("auth/delete/", delete_account),
    path("search/", search),
    path("", include(router.urls)),
]
