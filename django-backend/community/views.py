from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated
from django.contrib.auth import get_user_model
from django.contrib.contenttypes.models import ContentType
from django.db.models import Count, Prefetch, Q, Sum, Case, When, IntegerField
from django.db import transaction, IntegrityError
from django.utils import timezone
from datetime import timedelta

from .models import Post, Comment, Like
from .serializers import (
    PostSerializer, CommentSerializer, UserSerializer,
    LeaderboardSerializer, LikeSerializer
)

User = get_user_model()


class PostViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Post model with optimized querying to prevent N+1.
    
    Critical optimizations:
    1. select_related('author') - joins user table for post authors
    2. prefetch_related for comments tree - fetches all comments in one query
    3. annotate like_count - aggregates likes without separate queries
    """
    serializer_class = PostSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    
    def get_queryset(self):
        """
        Optimized queryset that prefetches all related data.
        This prevents N+1 queries when serializing posts with comments.
        """
        return Post.objects.select_related('author').prefetch_related(
            Prefetch(
                'comments',
                queryset=Comment.objects.select_related('author')
                    .prefetch_related('likes')
                    .annotate(like_count=Count('likes', distinct=True))
            ),
            'likes'
        ).annotate(
            like_count=Count('likes', distinct=True)
        )
    
    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def like(self, request, pk=None):
        """
        Like a post with race condition handling.
        
        Uses database-level unique constraint to prevent double likes.
        The unique_together constraint on Like model ensures atomicity.
        """
        post = self.get_object()
        content_type = ContentType.objects.get_for_model(Post)
        
        try:
            # Use get_or_create with atomic transaction to prevent race conditions
            with transaction.atomic():
                like, created = Like.objects.get_or_create(
                    user=request.user,
                    content_type=content_type,
                    object_id=post.id
                )
                
                if created:
                    return Response({
                        'message': 'Post liked successfully',
                        'like_count': post.likes.count()
                    }, status=status.HTTP_201_CREATED)
                else:
                    return Response({
                        'message': 'Already liked',
                        'like_count': post.likes.count()
                    }, status=status.HTTP_200_OK)
        
        except IntegrityError:
            # Handle edge case where constraint is violated
            return Response({
                'error': 'Already liked'
            }, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def unlike(self, request, pk=None):
        """
        Remove like from a post.
        """
        post = self.get_object()
        content_type = ContentType.objects.get_for_model(Post)
        
        deleted_count, _ = Like.objects.filter(
            user=request.user,
            content_type=content_type,
            object_id=post.id
        ).delete()
        
        if deleted_count > 0:
            return Response({
                'message': 'Like removed',
                'like_count': post.likes.count()
            }, status=status.HTTP_200_OK)
        else:
            return Response({
                'error': 'Not liked'
            }, status=status.HTTP_400_BAD_REQUEST)


class CommentViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Comment model with MPTT support.
    """
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    
    def get_queryset(self):
        """
        Optimized queryset for comments.
        """
        queryset = Comment.objects.select_related('author', 'post').prefetch_related(
            'likes'
        ).annotate(
            like_count=Count('likes', distinct=True)
        )
        
        # Filter by post if provided
        post_id = self.request.query_params.get('post')
        if post_id:
            queryset = queryset.filter(post_id=post_id)
        
        return queryset
    
    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def like(self, request, pk=None):
        """
        Like a comment with race condition handling.
        """
        comment = self.get_object()
        content_type = ContentType.objects.get_for_model(Comment)
        
        try:
            with transaction.atomic():
                like, created = Like.objects.get_or_create(
                    user=request.user,
                    content_type=content_type,
                    object_id=comment.id
                )
                
                if created:
                    return Response({
                        'message': 'Comment liked successfully',
                        'like_count': comment.likes.count()
                    }, status=status.HTTP_201_CREATED)
                else:
                    return Response({
                        'message': 'Already liked',
                        'like_count': comment.likes.count()
                    }, status=status.HTTP_200_OK)
        
        except IntegrityError:
            return Response({
                'error': 'Already liked'
            }, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def unlike(self, request, pk=None):
        """
        Remove like from a comment.
        """
        comment = self.get_object()
        content_type = ContentType.objects.get_for_model(Comment)
        
        deleted_count, _ = Like.objects.filter(
            user=request.user,
            content_type=content_type,
            object_id=comment.id
        ).delete()
        
        if deleted_count > 0:
            return Response({
                'message': 'Like removed',
                'like_count': comment.likes.count()
            }, status=status.HTTP_200_OK)
        else:
            return Response({
                'error': 'Not liked'
            }, status=status.HTTP_400_BAD_REQUEST)


class UserViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for User model - read only.
    """
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]


class LeaderboardViewSet(viewsets.ViewSet):
    """
    ViewSet for the leaderboard showing top 5 users by karma in last 24 hours.
    
    Critical: Karma is calculated dynamically from Like records, not stored.
    This ensures accuracy and allows for flexible time ranges.
    """
    permission_classes = [IsAuthenticatedOrReadOnly]
    
    def list(self, request):
        """
        Get top 5 users by karma earned in the last 24 hours.
        
        The query:
        1. Calculates time threshold (24 hours ago)
        2. Joins User with their posts and comments
        3. Joins those with likes received in last 24h
        4. Aggregates karma_value (5 for post likes, 1 for comment likes)
        5. Orders by total karma and limits to top 5
        """
        time_threshold = timezone.now() - timedelta(hours=24)
        
        # Calculate karma for each user
        users = User.objects.annotate(
            karma_24h=Sum(
                Case(
                    # Sum karma from likes on user's posts
                    When(
                        posts__likes__created_at__gte=time_threshold,
                        then='posts__likes__karma_value'
                    ),
                    # Sum karma from likes on user's comments
                    When(
                        comments__likes__created_at__gte=time_threshold,
                        then='comments__likes__karma_value'
                    ),
                    default=0,
                    output_field=IntegerField()
                ),
                distinct=True
            )
        ).filter(
            karma_24h__gt=0
        ).order_by('-karma_24h')[:5]
        
        serializer = LeaderboardSerializer(users, many=True)
        return Response(serializer.data)
