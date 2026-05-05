from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db.models import Q
from django.db import transaction
from django.utils.text import slugify
from django.conf import settings
from rest_framework import generics, viewsets, status
from rest_framework.decorators import api_view, permission_classes, authentication_classes, action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Community, Profile, Post, Comment, MessageThread, Message, SkillAlert, Review
from .serializers import (
    CommunitySerializer, ProfileSerializer, PostSerializer, CommentSerializer,
    ThreadSerializer, MessageSerializer, RegisterSerializer, SkillAlertSerializer,
    PasswordResetRequestSerializer, ReviewSerializer, ReviewHighlightSerializer
)
from .permissions import IsSelfProfileOrReadOnly, LenientReadJWTAuthentication
from .locations import get_city_coords

def get_or_create_community(city: str, state: str) -> Community | None:
    city = (city or "").strip()
    state = (state or "").strip()
    if not city or not state:
        return None
    latitude, longitude = get_city_coords(city, state)
    community, created = Community.objects.get_or_create(
        city=city,
        state=state,
        defaults={
            "name": f"{city}, {state}",
            "latitude": latitude,
            "longitude": longitude,
        }
    )
    if not created and latitude is not None and longitude is not None:
        changed = False
        if community.latitude is None:
            community.latitude = latitude
            changed = True
        if community.longitude is None:
            community.longitude = longitude
            changed = True
        if changed:
            community.save(update_fields=["latitude", "longitude"])
    return community


def community_coords(community: Community | None) -> tuple[float | None, float | None]:
    if not community:
        return None, None
    return community.latitude, community.longitude


def build_unique_username(email: str, name: str) -> str:
    base = slugify((email or "").split("@", 1)[0]) or slugify(name) or "googleuser"
    base = base[:140]
    username = base
    suffix = 1
    while User.objects.filter(username=username).exists():
        suffix_text = str(suffix)
        username = f"{base[:150 - len(suffix_text) - 1]}-{suffix_text}"
        suffix += 1
    return username


@api_view(["POST"])
@permission_classes([AllowAny])
def token_obtain(request):
    identifier = (
        request.data.get("username")
        or request.data.get("email")
        or request.data.get("identifier")
        or ""
    ).strip()
    password = request.data.get("password") or ""

    if not identifier or not password:
        return Response({"detail": "Username/email and password are required."}, status=400)

    username = identifier
    if "@" in identifier:
        user = User.objects.filter(email__iexact=identifier).first()
        if user:
            username = user.username

    user = authenticate(request, username=username, password=password)
    if not user:
        return Response({"detail": "Login failed. Check username/email and password."}, status=401)

    refresh = RefreshToken.for_user(user)
    data = {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }
    if hasattr(user, "profile"):
        data["profile"] = ProfileSerializer(user.profile, context={"request": request}).data
    return Response(data)


@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    ser = RegisterSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    data = ser.validated_data
    if User.objects.filter(username=data["username"]).exists():
        return Response({"detail": "Username already taken."}, status=400)
    email = (data.get("email") or "").strip().lower()
    if email and User.objects.filter(email__iexact=email).exists():
        return Response({"detail": "Email already registered."}, status=400)

    user = User.objects.create_user(username=data["username"], email=email, password=data["password"])
    city = data.get("city", "")
    state = data.get("state", "")
    community = get_or_create_community(city, state)
    latitude, longitude = community_coords(community)

    Profile.objects.create(
        user=user,
        display_name=data["display_name"],
        skill_description=data.get("skill_description", ""),
        city=city,
        state=state,
        latitude=latitude,
        longitude=longitude,
        community=community,
    )
    return Response({"detail": "Registered."}, status=201)


@api_view(["POST"])
@permission_classes([AllowAny])
def password_reset_request(request):
    ser = PasswordResetRequestSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    return Response({
        "detail": "If an account exists for that email, password reset instructions will be sent."
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def google_auth(request):
    credential = (request.data.get("credential") or "").strip()
    if not credential:
        return Response({"detail": "Google credential is required."}, status=400)
    if not settings.GOOGLE_OAUTH_CLIENT_ID:
        return Response({"detail": "Google sign-in is not configured on the server."}, status=503)

    try:
        from google.auth.transport import requests as google_requests
        from google.auth.exceptions import TransportError
        from google.oauth2 import id_token
    except ImportError:
        return Response({"detail": "Google auth support is not installed on the server."}, status=503)

    try:
        idinfo = id_token.verify_oauth2_token(
            credential,
            google_requests.Request(),
            settings.GOOGLE_OAUTH_CLIENT_ID,
        )
    except ValueError:
        return Response({"detail": "Invalid Google sign-in token."}, status=400)
    except TransportError:
        return Response({
            "detail": "Could not verify Google sign-in right now. Check your internet connection and try again."
        }, status=503)

    if idinfo.get("iss") not in {"accounts.google.com", "https://accounts.google.com"}:
        return Response({"detail": "Invalid Google token issuer."}, status=400)
    if not idinfo.get("email_verified"):
        return Response({"detail": "Google account email is not verified."}, status=400)

    email = (idinfo.get("email") or "").strip().lower()
    if not email:
        return Response({"detail": "Google account did not provide an email."}, status=400)

    display_name = (idinfo.get("name") or email.split("@", 1)[0]).strip()

    with transaction.atomic():
        user = User.objects.filter(email__iexact=email).first()
        if not user:
            user = User.objects.create_user(
                username=build_unique_username(email, display_name),
                email=email,
            )
        elif not user.email:
            user.email = email
            user.save(update_fields=["email"])

        profile, created = Profile.objects.get_or_create(
            user=user,
            defaults={
                "display_name": display_name,
                "skill_description": "",
                "city": "",
                "state": "",
                "community": None,
            },
        )

        if not created and not profile.display_name.strip():
            profile.display_name = display_name
            profile.save(update_fields=["display_name"])

    refresh = RefreshToken.for_user(user)
    return Response({
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "profile": ProfileSerializer(profile, context={"request": request}).data,
        "created": created,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    profile = request.user.profile
    return Response(ProfileSerializer(profile, context={"request": request}).data)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def delete_account(request):
    request.user.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


class CommunityViewSet(viewsets.ModelViewSet):
    queryset = Community.objects.all()
    serializer_class = CommunitySerializer
    authentication_classes = [LenientReadJWTAuthentication]

    def get_queryset(self):
        qs = super().get_queryset()
        if self.action == "list":
            missing_coords = qs.filter(Q(latitude__isnull=True) | Q(longitude__isnull=True))[:10]
            for community in missing_coords:
                latitude, longitude = get_city_coords(community.city, community.state)
                if latitude is not None and longitude is not None:
                    community.latitude = latitude
                    community.longitude = longitude
                    community.save(update_fields=["latitude", "longitude"])
        return qs

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return []
        return [IsAuthenticated()]


class ProfileViewSet(viewsets.ModelViewSet):
    queryset = Profile.objects.select_related("user", "community").all()
    serializer_class = ProfileSerializer
    permission_classes = [IsSelfProfileOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    authentication_classes = [LenientReadJWTAuthentication]

    def perform_update(self, serializer):
        city = serializer.validated_data.get("city", serializer.instance.city)
        state = serializer.validated_data.get("state", serializer.instance.state)
        community = get_or_create_community(city, state)
        latitude, longitude = community_coords(community)
        serializer.save(community=community, latitude=latitude, longitude=longitude)


class PostViewSet(viewsets.ModelViewSet):
    queryset = Post.objects.select_related(
        "author__user", "author__community", "community"
    ).prefetch_related(
        "comments__author__user", "comments__author__community"
    ).all()
    serializer_class = PostSerializer
    authentication_classes = [LenientReadJWTAuthentication]

    def get_queryset(self):
        qs = super().get_queryset()
        community_id = self.request.query_params.get("community_id")
        if community_id:
            qs = qs.filter(community_id=community_id)
        return qs

    def perform_create(self, serializer):
        profile = self.request.user.profile
        community_id = serializer.validated_data.get("community_id")
        if not community_id and profile.community_id:
            community_id = profile.community_id
        community = Community.objects.get(id=community_id)
        serializer.save(author=profile, community=community)

class CommentViewSet(viewsets.ModelViewSet):
    queryset = Comment.objects.select_related("author__user", "author__community", "post").all()
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        post_id = self.request.query_params.get("post_id")
        if post_id:
            qs = qs.filter(post_id=post_id)
        return qs

    def perform_create(self, serializer):
        post_id = serializer.validated_data.get("post_id")
        post = Post.objects.get(id=post_id)
        serializer.save(author=self.request.user.profile, post=post)

@api_view(["GET"])
@permission_classes([AllowAny])
@authentication_classes([])
def search(request):
    q = (request.query_params.get("q") or "").strip()
    if not q:
        return Response({"profiles": [], "communities": []})

    profiles = Profile.objects.select_related("user", "community").filter(
        Q(display_name__icontains=q) |
        Q(user__username__icontains=q) |
        Q(skill_description__icontains=q) |
        Q(city__icontains=q) |
        Q(state__icontains=q)
    )[:30]

    communities = Community.objects.filter(
        Q(city__icontains=q) |
        Q(state__icontains=q) |
        Q(name__icontains=q) |
        Q(members__display_name__icontains=q) |
        Q(members__user__username__icontains=q)
    ).distinct()[:30]

    return Response({
        "profiles": ProfileSerializer(profiles, many=True, context={"request": request}).data,
        "communities": CommunitySerializer(communities, many=True).data
    })


class ThreadViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ThreadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        p = self.request.user.profile
        return MessageThread.objects.filter(Q(a=p) | Q(b=p)).select_related(
            "a__user", "b__user"
        ).prefetch_related("messages__sender__user")

    @action(detail=False, methods=["POST"])
    def with_user(self, request):
        other_id = request.data.get("profile_id")
        if not other_id:
            return Response({"detail": "profile_id required"}, status=400)
        mep = request.user.profile
        try:
            other = Profile.objects.get(id=other_id)
        except Profile.DoesNotExist:
            return Response({"detail": "Profile not found"}, status=404)

        a, b = MessageThread.normalize_pair(mep, other)
        thread, _ = MessageThread.objects.get_or_create(a=a, b=b)
        return Response(ThreadSerializer(thread, context={"request": request}).data)

    @action(detail=True, methods=["POST"])
    def send(self, request, pk=None):
        thread = self.get_queryset().filter(id=pk).first()
        if not thread:
            return Response({"detail": "Thread not found"}, status=404)
        body = (request.data.get("body") or "").strip()
        if not body:
            return Response({"detail": "Message body required"}, status=400)
        msg = Message.objects.create(thread=thread, sender=request.user.profile, body=body)
        return Response(MessageSerializer(msg).data, status=201)


class SkillAlertViewSet(viewsets.ModelViewSet):
    serializer_class = SkillAlertSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "delete"]

    def get_queryset(self):
        return SkillAlert.objects.filter(profile=self.request.user.profile)

    def create(self, request, *args, **kwargs):
        query = (request.data.get("query") or "").strip()
        if not query:
            return Response({"detail": "query required"}, status=400)

        alert, created = SkillAlert.objects.get_or_create(
            profile=request.user.profile,
            query=query,
        )
        serializer = self.get_serializer(alert)
        return Response(serializer.data, status=201 if created else 200)

    @action(detail=False, methods=["GET"], url_path="matches")
    def matches(self, request):
        profile = request.user.profile
        matches = []

        for alert in self.get_queryset():
            query = alert.query.strip()
            if not query:
                continue

            matching_profiles = Profile.objects.select_related("user", "community").filter(
                skill_description__icontains=query
            ).exclude(
                id=profile.id
            ).filter(
                Q(created_at__gte=alert.created_at) | Q(updated_at__gte=alert.created_at)
            ).order_by("-updated_at")[:5]

            if matching_profiles:
                matches.append({
                    "alert": SkillAlertSerializer(alert).data,
                    "profiles": ProfileSerializer(
                        matching_profiles,
                        many=True,
                        context={"request": request},
                    ).data,
                })

        return Response(matches)


@api_view(["GET"])
@permission_classes([AllowAny])
@authentication_classes([])
def review_highlights(request):
    reviews = Review.objects.exclude(comment="").select_related(
        "reviewer__user",
        "reviewer__community",
        "reviewee__user",
        "reviewee__community",
    ).order_by("-rating", "-created_at")[:6]
    return Response(ReviewHighlightSerializer(reviews, many=True, context={"request": request}).data)


class ReviewListCreateView(generics.ListCreateAPIView):
    serializer_class = ReviewSerializer
    authentication_classes = [LenientReadJWTAuthentication]

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_queryset(self):
        profile_id = self.kwargs["profile_id"]
        return Review.objects.filter(reviewee_id=profile_id).select_related(
            "reviewer__user", "reviewer__community", "reviewee__user", "reviewee__community"
        )

    def create(self, request, *args, **kwargs):
        reviewee_id = self.kwargs["profile_id"]
        reviewer = request.user.profile

        if reviewer.id == reviewee_id:
            return Response({"detail": "You cannot review yourself."}, status=400)

        if Review.objects.filter(reviewer=reviewer, reviewee_id=reviewee_id).exists():
            return Response(
                {"detail": "You've already reviewed this profile. Edit your existing review instead."},
                status=409,
            )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(reviewer=reviewer, reviewee_id=reviewee_id)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=201, headers=headers)

    def patch(self, request, *args, **kwargs):
        reviewee_id = self.kwargs["profile_id"]
        reviewer = request.user.profile

        if reviewer.id == reviewee_id:
            return Response({"detail": "You cannot review yourself."}, status=400)

        review = Review.objects.filter(reviewer=reviewer, reviewee_id=reviewee_id).first()
        if not review:
            return Response(
                {"detail": "You have not reviewed this profile yet."},
                status=404,
            )

        serializer = self.get_serializer(review, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
