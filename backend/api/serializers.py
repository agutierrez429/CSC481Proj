from django.contrib.auth.models import User
from rest_framework import serializers
from .models import Community, Profile, Post, Comment, MessageThread, Message, SkillAlert, Review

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
    profile_picture_url = serializers.SerializerMethodField()
    average_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = [
            "id",
            "user",
            "display_name",
            "skill_description",
            "city",
            "state",
            "latitude",
            "longitude",
            "community",
            "community_id",
            "profile_picture",
            "profile_picture_url",
            "average_rating",
            "review_count",
            "created_at",
            "updated_at",
        ]

    def get_profile_picture_url(self, obj):
        if not self._has_profile_picture_file(obj):
            return None

        request = self.context.get("request")
        if request:
            return request.build_absolute_uri(obj.profile_picture.url)
        return obj.profile_picture.url

    def _has_profile_picture_file(self, obj):
        if not obj.profile_picture:
            return False
        try:
            return obj.profile_picture.storage.exists(obj.profile_picture.name)
        except (OSError, ValueError):
            return False

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if not self._has_profile_picture_file(instance):
            data["profile_picture"] = None
        return data

    def get_average_rating(self, obj):
        return obj.average_rating

    def get_review_count(self, obj):
        return obj.received_reviews.count()

class CommentSerializer(serializers.ModelSerializer):
    author = ProfileSerializer(read_only=True)
    post_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = Comment
        fields = ["id", "author", "post_id", "content", "created_at"]

class PostSerializer(serializers.ModelSerializer):
    author = ProfileSerializer(read_only=True)
    community = CommunitySerializer(read_only=True)
    community_id = serializers.IntegerField(write_only=True)
    comments = CommentSerializer(many=True, read_only=True)

    class Meta:
        model = Post
        fields = ["id", "author", "community", "community_id", "content", "created_at", "comments"]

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


class SkillAlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = SkillAlert
        fields = ["id", "query", "created_at"]

class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField()
    email = serializers.EmailField(required=False, allow_blank=True)
    password = serializers.CharField(min_length=6, write_only=True)
    display_name = serializers.CharField()
    skill_description = serializers.CharField(required=False, allow_blank=True)
    city = serializers.CharField(required=False, allow_blank=True)
    state = serializers.CharField(required=False, allow_blank=True)


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

class ReviewSerializer(serializers.ModelSerializer):
    reviewer = ProfileSerializer(read_only=True)

    class Meta:
        model = Review
        fields = ["id", "reviewer", "reviewee", "rating", "comment", "created_at"]
        read_only_fields = ["reviewer", "reviewee", "created_at"]

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError("Rating must be between 1.0 and 5.0.")
        return value


class ReviewHighlightSerializer(serializers.ModelSerializer):
    reviewer = ProfileSerializer(read_only=True)
    reviewee = ProfileSerializer(read_only=True)

    class Meta:
        model = Review
        fields = ["id", "reviewer", "reviewee", "rating", "comment", "created_at"]
