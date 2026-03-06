from django.contrib.auth.models import User
from django.db.models import Q
from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import Community, Profile, Post, MessageThread, Message
from .serializers import (
    CommunitySerializer, ProfileSerializer, PostSerializer,
    ThreadSerializer, MessageSerializer, RegisterSerializer
)
from .permissions import IsSelfProfileOrReadOnly

def get_or_create_community(city: str, state: str) -> Community | None:
    city = (city or "").strip()
    state = (state or "").strip()
    if not city or not state:
        return None
    community, _ = Community.objects.get_or_create(
        city=city, state=state,
        defaults={"name": f"{city}, {state}"}
    )
    return community

@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    ser = RegisterSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    data = ser.validated_data
    if User.objects.filter(username=data["username"]).exists():
        return Response({"detail": "Username already taken."}, status=400)

    user = User.objects.create_user(username=data["username"], password=data["password"])
    community = get_or_create_community(data.get("city",""), data.get("state",""))

    Profile.objects.create(
        user=user,
        display_name=data["display_name"],
        skill_description=data.get("skill_description",""),
        city=data.get("city",""),
        state=data.get("state",""),
        community=community,
    )
    return Response({"detail": "Registered."}, status=201)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    profile = request.user.profile
    return Response(ProfileSerializer(profile).data)

@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def delete_account(request):
    request.user.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)

class CommunityViewSet(viewsets.ModelViewSet):
    queryset = Community.objects.all()
    serializer_class = CommunitySerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return []
        return [IsAuthenticated()]

class ProfileViewSet(viewsets.ModelViewSet):
    queryset = Profile.objects.select_related("user", "community").all()
    serializer_class = ProfileSerializer
    permission_classes = [IsSelfProfileOrReadOnly]

    def perform_update(self, serializer):
        # Auto-assign community based on city/state
        city = serializer.validated_data.get("city", serializer.instance.city)
        state = serializer.validated_data.get("state", serializer.instance.state)
        community = get_or_create_community(city, state)
        serializer.save(community=community)

class PostViewSet(viewsets.ModelViewSet):
    queryset = Post.objects.select_related("author__user", "author__community", "community").all()
    serializer_class = PostSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        community_id = self.request.query_params.get("community_id")
        if community_id:
            qs = qs.filter(community_id=community_id)
        return qs

    def perform_create(self, serializer):
        profile = self.request.user.profile
        # default to user's community if not supplied
        community_id = serializer.validated_data.get("community_id")
        if not community_id and profile.community_id:
            community_id = profile.community_id
        community = Community.objects.get(id=community_id)
        serializer.save(author=profile, community=community)

@api_view(["GET"])
@permission_classes([AllowAny])
def search(request):
    q = (request.query_params.get("q") or "").strip()
    if not q:
        return Response({"profiles": [], "communities": []})

    profiles = Profile.objects.select_related("user", "community").filter(
        Q(display_name__icontains=q) |
        Q(skill_description__icontains=q) |
        Q(city__icontains=q) |
        Q(state__icontains=q)
    )[:30]

    communities = Community.objects.filter(
        Q(city__icontains=q) |
        Q(state__icontains=q) |
        Q(name__icontains=q)
    )[:30]

    return Response({
        "profiles": ProfileSerializer(profiles, many=True).data,
        "communities": CommunitySerializer(communities, many=True).data
    })

class ThreadViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ThreadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        p = self.request.user.profile
        return MessageThread.objects.filter(Q(a=p) | Q(b=p)).select_related("a__user","b__user").prefetch_related("messages__sender__user")

    @action(detail=False, methods=["POST"])
    def with_user(self, request):
        other_id = request.data.get("profile_id")
        if not other_id:
            return Response({"detail":"profile_id required"}, status=400)
        mep = request.user.profile
        try:
            other = Profile.objects.get(id=other_id)
        except Profile.DoesNotExist:
            return Response({"detail":"Profile not found"}, status=404)

        a, b = MessageThread.normalize_pair(mep, other)
        thread, _ = MessageThread.objects.get_or_create(a=a, b=b)
        return Response(ThreadSerializer(thread).data)

    @action(detail=True, methods=["POST"])
    def send(self, request, pk=None):
        thread = self.get_queryset().filter(id=pk).first()
        if not thread:
            return Response({"detail":"Thread not found"}, status=404)
        body = (request.data.get("body") or "").strip()
        if not body:
            return Response({"detail":"Message body required"}, status=400)
        msg = Message.objects.create(thread=thread, sender=request.user.profile, body=body)
        return Response(MessageSerializer(msg).data, status=201)
