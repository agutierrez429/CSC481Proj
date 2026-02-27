from django.contrib import admin
from .models import Community, Profile, Post, MessageThread, Message

admin.site.register(Community)
admin.site.register(Profile)
admin.site.register(Post)
admin.site.register(MessageThread)
admin.site.register(Message)
