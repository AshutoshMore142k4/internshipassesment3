from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Post, Comment, Like
from django.contrib.contenttypes.models import ContentType

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """
    User serializer with karma calculation.
    """
    karma_24h = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'bio', 'karma_24h', 'created_at']
        read_only_fields = ['karma_24h', 'created_at']
    
    def get_karma_24h(self, obj):
        return obj.get_karma_last_24h()


class RecursiveCommentSerializer(serializers.ModelSerializer):
    """
    Recursive serializer for nested comments.
    
    Critical: This uses prefetched data from the ViewSet to avoid N+1 queries.
    Never call obj.children.all() here - use the prefetched 'children' instead.
    """
    author = UserSerializer(read_only=True)
    children = serializers.SerializerMethodField()
    like_count = serializers.IntegerField(read_only=True)
    is_liked = serializers.SerializerMethodField()
    
    class Meta:
        model = Comment
        fields = [
            'id', 'author', 'post', 'parent', 'content',
            'like_count', 'is_liked', 'children', 'created_at', 'level'
        ]
        read_only_fields = ['created_at', 'level']
    
    def get_children(self, obj):
        """
        Serialize children using prefetched data.
        This is critical for avoiding N+1 queries.
        """
        # Use get_cached_trees to leverage MPTT's tree caching
        if hasattr(obj, '_cached_children'):
            children = obj._cached_children
        else:
            # Fallback to get_children() which uses prefetch
            children = obj.get_children()
        
        return RecursiveCommentSerializer(
            children,
            many=True,
            context=self.context
        ).data
    
    def get_is_liked(self, obj):
        """
        Check if current user has liked this comment.
        """
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            # Use prefetched likes to avoid query
            if hasattr(obj, 'prefetched_likes'):
                return any(like.user_id == request.user.id for like in obj.prefetched_likes)
            return obj.likes.filter(user=request.user).exists()
        return False


class CommentSerializer(serializers.ModelSerializer):
    """
    Main comment serializer for creating comments.
    """
    author = UserSerializer(read_only=True)
    like_count = serializers.IntegerField(read_only=True, required=False)
    is_liked = serializers.SerializerMethodField()
    
    class Meta:
        model = Comment
        fields = [
            'id', 'author', 'post', 'parent', 'content',
            'like_count', 'is_liked', 'created_at', 'level'
        ]
        read_only_fields = ['created_at', 'level']
    
    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.likes.filter(user=request.user).exists()
        return False
    
    def create(self, validated_data):
        # Set the author from the request
        validated_data['author'] = self.context['request'].user
        return super().create(validated_data)


class PostSerializer(serializers.ModelSerializer):
    """
    Post serializer with nested comments using MPTT tree structure.
    
    The ViewSet prefetches all comments and their relationships in a single query.
    """
    author = UserSerializer(read_only=True)
    comments = serializers.SerializerMethodField()
    like_count = serializers.IntegerField(read_only=True, required=False)
    comment_count = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()
    
    class Meta:
        model = Post
        fields = [
            'id', 'author', 'content', 'like_count', 'comment_count',
            'is_liked', 'comments', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']
    
    def get_comments(self, obj):
        """
        Return only root-level comments. Children are nested recursively.
        
        Critical: This uses prefetched comments to avoid N+1.
        """
        # Get only root comments (those without a parent)
        root_comments = [c for c in obj.comments.all() if c.parent_id is None]
        return RecursiveCommentSerializer(
            root_comments,
            many=True,
            context=self.context
        ).data
    
    def get_comment_count(self, obj):
        """
        Total number of comments (including nested ones).
        """
        return obj.comments.count()
    
    def get_is_liked(self, obj):
        """
        Check if current user has liked this post.
        """
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.likes.filter(user=request.user).exists()
        return False
    
    def create(self, validated_data):
        # Set the author from the request
        validated_data['author'] = self.context['request'].user
        return super().create(validated_data)


class LikeSerializer(serializers.ModelSerializer):
    """
    Serializer for creating likes on posts or comments.
    """
    class Meta:
        model = Like
        fields = ['id', 'user', 'content_type', 'object_id', 'karma_value', 'created_at']
        read_only_fields = ['user', 'karma_value', 'created_at']


class LeaderboardSerializer(serializers.Serializer):
    """
    Serializer for leaderboard data.
    """
    id = serializers.IntegerField()
    username = serializers.CharField()
    email = serializers.EmailField()
    bio = serializers.CharField()
    karma_24h = serializers.IntegerField()
    created_at = serializers.DateTimeField()
