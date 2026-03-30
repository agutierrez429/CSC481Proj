from django.contrib.auth.models import User
from rest_framework import serializers
from .models import Community, Profile, Post, MessageThread, Message

class CommunitySerializer(serializers.ModelSerializer):
    member_count = serializers.IntegerField(source="members.count", read_only=True)
    post_count = serializers.IntegerField(source="posts.count", read_only=True)

    class Meta:
        model = Community
        fields = [
            "id",
            "name",
            "city",
            "state",
            "latitude",
            "longitude",
            "member_count",
            "post_count",
            "members",
            "created_at",
        ]

class CommunityMemberSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = ["id", "display_name", "latitude", "longitude"]

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username"]

class ProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    community = CommunitySerializer(read_only=True)
    community_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)

    class Meta:
        model = Profile
        fields = ["id", "user", "display_name", "skill_description", "city", "state", "community", "community_id", "created_at"]

class PostSerializer(serializers.ModelSerializer):
    author = ProfileSerializer(read_only=True)
    community = CommunitySerializer(read_only=True)
    community_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = Post
        fields = ["id", "author", "community", "community_id", "content", "created_at"]

class MessageSerializer(serializers.ModelSerializer):
    sender = ProfileSerializer(read_only=True)

    class Meta:
        model = Message
        fields = ["id", "sender", "body", "created_at"]

class ThreadSerializer(serializers.ModelSerializer):
    a = ProfileSerializer(read_only=True)
    b = ProfileSerializer(read_only=True)
    messages = MessageSerializer(many=True, read_only=True)

    class Meta:
        model = MessageThread
        fields = ["id", "a", "b", "messages", "created_at"]

class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(min_length=6, write_only=True)
    display_name = serializers.CharField()
    skill_description = serializers.CharField(required=False, allow_blank=True)
    city = serializers.CharField(required=False, allow_blank=True)
    state = serializers.CharField(required=False, allow_blank=True)
