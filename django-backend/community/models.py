from django.db import models
from django.contrib.auth.models import AbstractUser
from django.contrib.contenttypes.fields import GenericForeignKey, GenericRelation
from django.contrib.contenttypes.models import ContentType
from django.utils import timezone
from django.db.models import Q, Sum, Case, When, IntegerField
from datetime import timedelta
from mptt.models import MPTTModel, TreeForeignKey


class User(AbstractUser):
    """
    Custom User model with karma tracking.
    """
    bio = models.TextField(max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def get_karma_last_24h(self):
        """
        Calculate karma earned in the last 24 hours dynamically.
        This ensures we don't store stale data and always get accurate results.
        
        Karma rules:
        - Post like = 5 karma
        - Comment like = 1 karma
        """
        time_threshold = timezone.now() - timedelta(hours=24)
        
        # Get all likes received in last 24 hours
        karma = Like.objects.filter(
            Q(post__author=self) | Q(comment__author=self),
            created_at__gte=time_threshold
        ).aggregate(
            total_karma=Sum('karma_value')
        )['total_karma'] or 0
        
        return karma
    
    def __str__(self):
        return self.username


class Post(models.Model):
    """
    A post in the community feed.
    """
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='posts')
    content = models.TextField(max_length=5000)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Generic relation for likes
    likes = GenericRelation('Like', related_query_name='post')
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['-created_at']),
            models.Index(fields=['author']),
        ]
    
    def __str__(self):
        return f"Post by {self.author.username} at {self.created_at}"
    
    def like_count(self):
        return self.likes.count()


class Comment(MPTTModel):
    """
    Threaded comment system using MPTT (Modified Preorder Tree Traversal).
    
    MPTT allows us to fetch entire comment trees in a single query by storing
    additional tree structure fields (lft, rght, tree_id, level).
    
    This prevents the N+1 query problem when loading nested comments.
    """
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='comments')
    parent = TreeForeignKey(
        'self',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='children'
    )
    content = models.TextField(max_length=1000)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Generic relation for likes
    likes = GenericRelation('Like', related_query_name='comment')
    
    class MPTTMeta:
        order_insertion_by = ['created_at']
    
    class Meta:
        ordering = ['tree_id', 'lft']
        indexes = [
            models.Index(fields=['post', 'tree_id', 'lft']),
            models.Index(fields=['author']),
            models.Index(fields=['-created_at']),
        ]
    
    def __str__(self):
        return f"Comment by {self.author.username} on {self.post.id}"
    
    def like_count(self):
        return self.likes.count()


class Like(models.Model):
    """
    Generic Like model that can be applied to both Posts and Comments.
    
    Uses GenericForeignKey to avoid separate like tables for each content type.
    Stores karma_value to track historical karma calculations.
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='likes')
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveIntegerField()
    content_object = GenericForeignKey('content_type', 'object_id')
    
    # Store karma value at creation time for historical accuracy
    # Post like = 5 karma, Comment like = 1 karma
    karma_value = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        # Ensure a user can only like a specific object once
        unique_together = ['user', 'content_type', 'object_id']
        indexes = [
            models.Index(fields=['content_type', 'object_id']),
            models.Index(fields=['user']),
            models.Index(fields=['-created_at']),
        ]
    
    def __str__(self):
        return f"{self.user.username} liked {self.content_object}"
    
    def save(self, *args, **kwargs):
        """
        Automatically calculate karma_value based on content type.
        """
        if not self.karma_value:
            if self.content_type.model == 'post':
                self.karma_value = 5
            elif self.content_type.model == 'comment':
                self.karma_value = 1
            else:
                self.karma_value = 0
        super().save(*args, **kwargs)
