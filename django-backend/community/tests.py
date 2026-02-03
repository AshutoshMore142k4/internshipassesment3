from django.test import TestCase, TransactionTestCase
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta
from django.db import connection
from django.test.utils import override_settings
from rest_framework.test import APITestCase, APIClient
from rest_framework import status
from threading import Thread
import time

from .models import Post, Comment, Like
from django.contrib.contenttypes.models import ContentType

User = get_user_model()


class LeaderboardCalculationTest(TestCase):
    """
    Test the leaderboard karma calculation logic.
    
    This is critical because:
    1. Karma must be calculated dynamically from Like records
    2. Only likes from last 24 hours should count
    3. Post likes = 5 karma, Comment likes = 1 karma
    """
    
    def setUp(self):
        # Create test users
        self.user1 = User.objects.create_user(username='user1', password='pass123')
        self.user2 = User.objects.create_user(username='user2', password='pass123')
        self.user3 = User.objects.create_user(username='user3', password='pass123')
        self.liker = User.objects.create_user(username='liker', password='pass123')
    
    def test_karma_calculation_post_likes(self):
        """
        Test that post likes correctly give 5 karma each.
        """
        # Create a post by user1
        post = Post.objects.create(author=self.user1, content='Test post')
        
        # Like it
        content_type = ContentType.objects.get_for_model(Post)
        Like.objects.create(
            user=self.liker,
            content_type=content_type,
            object_id=post.id
        )
        
        # Check karma
        karma = self.user1.get_karma_last_24h()
        self.assertEqual(karma, 5, "Post like should give 5 karma")
    
    def test_karma_calculation_comment_likes(self):
        """
        Test that comment likes correctly give 1 karma each.
        """
        # Create a post and comment
        post = Post.objects.create(author=self.user2, content='Test post')
        comment = Comment.objects.create(
            post=post,
            author=self.user1,
            content='Test comment'
        )
        
        # Like the comment
        content_type = ContentType.objects.get_for_model(Comment)
        Like.objects.create(
            user=self.liker,
            content_type=content_type,
            object_id=comment.id
        )
        
        # Check karma
        karma = self.user1.get_karma_last_24h()
        self.assertEqual(karma, 1, "Comment like should give 1 karma")
    
    def test_karma_24h_time_filter(self):
        """
        Test that only likes from last 24 hours are counted.
        """
        # Create a post
        post = Post.objects.create(author=self.user1, content='Test post')
        content_type = ContentType.objects.get_for_model(Post)
        
        # Create a like from 25 hours ago (should not count)
        old_like = Like.objects.create(
            user=self.liker,
            content_type=content_type,
            object_id=post.id
        )
        old_time = timezone.now() - timedelta(hours=25)
        Like.objects.filter(id=old_like.id).update(created_at=old_time)
        
        # Check karma - should be 0
        karma = self.user1.get_karma_last_24h()
        self.assertEqual(karma, 0, "Likes older than 24h should not count")
        
        # Create a recent like (should count)
        Like.objects.create(
            user=self.user2,
            content_type=content_type,
            object_id=post.id
        )
        
        # Check karma - should be 5
        karma = self.user1.get_karma_last_24h()
        self.assertEqual(karma, 5, "Recent likes should count")
    
    def test_karma_mixed_content_types(self):
        """
        Test karma calculation with both post and comment likes.
        """
        # Create post and comment
        post = Post.objects.create(author=self.user1, content='Test post')
        comment = Comment.objects.create(
            post=post,
            author=self.user1,
            content='Test comment'
        )
        
        # Like both
        post_ct = ContentType.objects.get_for_model(Post)
        comment_ct = ContentType.objects.get_for_model(Comment)
        
        Like.objects.create(user=self.liker, content_type=post_ct, object_id=post.id)
        Like.objects.create(user=self.user2, content_type=comment_ct, object_id=comment.id)
        
        # Check karma: 5 (post) + 1 (comment) = 6
        karma = self.user1.get_karma_last_24h()
        self.assertEqual(karma, 6, "Should sum karma from both posts and comments")
    
    def test_leaderboard_ordering(self):
        """
        Test that leaderboard correctly orders users by karma.
        """
        # Create posts for different users
        post1 = Post.objects.create(author=self.user1, content='Post 1')
        post2 = Post.objects.create(author=self.user2, content='Post 2')
        post3 = Post.objects.create(author=self.user3, content='Post 3')
        
        content_type = ContentType.objects.get_for_model(Post)
        
        # User1 gets 1 like (5 karma)
        Like.objects.create(user=self.liker, content_type=content_type, object_id=post1.id)
        
        # User2 gets 2 likes (10 karma)
        Like.objects.create(user=self.liker, content_type=content_type, object_id=post2.id)
        Like.objects.create(user=self.user1, content_type=content_type, object_id=post2.id)
        
        # User3 gets 0 likes (0 karma)
        
        # Check ordering
        user1_karma = self.user1.get_karma_last_24h()
        user2_karma = self.user2.get_karma_last_24h()
        user3_karma = self.user3.get_karma_last_24h()
        
        self.assertEqual(user1_karma, 5)
        self.assertEqual(user2_karma, 10)
        self.assertEqual(user3_karma, 0)
        
        # Verify user2 has more karma than user1
        self.assertGreater(user2_karma, user1_karma)


class RaceConditionTest(TransactionTestCase):
    """
    Test that the like system handles concurrent requests correctly.
    
    This prevents users from spamming the like button to inflate karma.
    Uses database-level unique constraint to ensure atomicity.
    """
    
    def setUp(self):
        self.user = User.objects.create_user(username='testuser', password='pass123')
        self.liker = User.objects.create_user(username='liker', password='pass123')
        self.post = Post.objects.create(author=self.user, content='Test post')
    
    def test_unique_constraint_prevents_double_like(self):
        """
        Test that the database constraint prevents duplicate likes.
        """
        content_type = ContentType.objects.get_for_model(Post)
        
        # Create first like
        like1 = Like.objects.create(
            user=self.liker,
            content_type=content_type,
            object_id=self.post.id
        )
        
        # Try to create duplicate - should raise IntegrityError
        from django.db import IntegrityError
        with self.assertRaises(IntegrityError):
            Like.objects.create(
                user=self.liker,
                content_type=content_type,
                object_id=self.post.id
            )
        
        # Verify only one like exists
        like_count = Like.objects.filter(
            user=self.liker,
            content_type=content_type,
            object_id=self.post.id
        ).count()
        self.assertEqual(like_count, 1)


class CommentTreeTest(TestCase):
    """
    Test the nested comment tree structure using MPTT.
    """
    
    def setUp(self):
        self.user = User.objects.create_user(username='testuser', password='pass123')
        self.post = Post.objects.create(author=self.user, content='Test post')
    
    def test_nested_comments(self):
        """
        Test creating nested comments and verify tree structure.
        """
        # Create root comment
        root = Comment.objects.create(
            post=self.post,
            author=self.user,
            content='Root comment'
        )
        
        # Create child comment
        child1 = Comment.objects.create(
            post=self.post,
            author=self.user,
            parent=root,
            content='Child 1'
        )
        
        # Create grandchild comment
        grandchild = Comment.objects.create(
            post=self.post,
            author=self.user,
            parent=child1,
            content='Grandchild'
        )
        
        # Verify tree structure
        self.assertEqual(root.level, 0)
        self.assertEqual(child1.level, 1)
        self.assertEqual(grandchild.level, 2)
        
        # Verify parent-child relationships
        self.assertIsNone(root.parent)
        self.assertEqual(child1.parent, root)
        self.assertEqual(grandchild.parent, child1)
        
        # Verify descendants
        descendants = root.get_descendants()
        self.assertEqual(descendants.count(), 2)
        self.assertIn(child1, descendants)
        self.assertIn(grandchild, descendants)


class APIEndpointTest(APITestCase):
    """
    Test the REST API endpoints.
    """
    
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='testuser', password='pass123')
        self.client.force_authenticate(user=self.user)
    
    def test_create_post(self):
        """
        Test creating a post via API.
        """
        url = '/api/posts/'
        data = {'content': 'Test post content'}
        response = self.client.post(url, data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Post.objects.count(), 1)
        self.assertEqual(Post.objects.first().content, 'Test post content')
    
    def test_like_post_endpoint(self):
        """
        Test the like endpoint with race condition handling.
        """
        post = Post.objects.create(author=self.user, content='Test post')
        url = f'/api/posts/{post.id}/like/'
        
        # First like should succeed
        response = self.client.post(url)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        # Second like should return 200 (already liked)
        response = self.client.post(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # Verify only one like exists
        self.assertEqual(post.likes.count(), 1)
    
    def test_leaderboard_endpoint(self):
        """
        Test the leaderboard endpoint.
        """
        # Create some posts and likes
        post = Post.objects.create(author=self.user, content='Test')
        content_type = ContentType.objects.get_for_model(Post)
        Like.objects.create(
            user=User.objects.create_user(username='liker', password='pass'),
            content_type=content_type,
            object_id=post.id
        )
        
        url = '/api/leaderboard/'
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsInstance(response.data, list)
