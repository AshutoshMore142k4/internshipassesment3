# Tests - GitHub Copilot Instructions

These test cases verify the critical requirements.

---

## 1. Leaderboard 24h Calculation Test

**File:** `leaderboard/tests.py`

**Copilot Prompt:**
```python
# Create pytest test that verifies 24h karma calculation:
import pytest
from django.utils import timezone
from datetime import timedelta
from django.contrib.contenttypes.models import ContentType

@pytest.mark.django_db
class TestLeaderboard:
    
    def test_karma_only_counts_last_24_hours(self, client, django_user_model):
        """Karma older than 24 hours should NOT count in leaderboard"""
        
        # Create users
        user1 = django_user_model.objects.create_user('user1', 'u1@test.com', 'pass')
        user2 = django_user_model.objects.create_user('user2', 'u2@test.com', 'pass')
        liker = django_user_model.objects.create_user('liker', 'l@test.com', 'pass')
        
        # Create posts
        post1 = Post.objects.create(author=user1, content='New post')
        post2 = Post.objects.create(author=user2, content='Old post')
        
        # Add recent like to user1's post (1 hour ago)
        recent_like = Like.objects.create(user=liker, content_object=post1)
        recent_like.created_at = timezone.now() - timedelta(hours=1)
        recent_like.save()
        
        # Add old like to user2's post (25 hours ago - should NOT count)
        old_like = Like.objects.create(user=liker, content_object=post2)
        old_like.created_at = timezone.now() - timedelta(hours=25)
        old_like.save()
        
        # Get leaderboard
        response = client.get('/api/leaderboard/')
        
        # user1 should appear with 5 karma (1 post like * 5)
        assert response.status_code == 200
        assert len(response.data) == 1
        assert response.data[0]['user']['username'] == 'user1'
        assert response.data[0]['karma_24h'] == 5
        
    def test_karma_calculation_post_vs_comment(self, client, django_user_model):
        """Post likes = 5 karma, Comment likes = 1 karma"""
        
        user = django_user_model.objects.create_user('user1', 'u@test.com', 'pass')
        liker = django_user_model.objects.create_user('liker', 'l@test.com', 'pass')
        
        # Create post and comment
        post = Post.objects.create(author=user, content='Post')
        comment = Comment.objects.create(post=post, author=user, content='Comment')
        
        # 2 post likes = 10 karma
        Like.objects.create(user=liker, content_object=post)
        # 3 comment likes = 3 karma
        Like.objects.create(user=liker, content_object=comment)
        
        response = client.get('/api/leaderboard/')
        
        # Total: 10 + 3 = 13 karma
        assert response.data[0]['karma_24h'] == 13
```

---

## 2. N+1 Query Prevention Test

**File:** `posts/tests.py`

**Copilot Prompt:**
```python
# Test that fetching post with many comments doesn't cause N+1 queries
import pytest
from django.test.utils import CaptureQueriesContext
from django.db import connection

@pytest.mark.django_db
class TestQueryOptimization:
    
    def test_post_detail_query_count(self, client, django_user_model):
        """Fetching a post with 50 nested comments should use < 10 queries"""
        
        user = django_user_model.objects.create_user('author', 'a@test.com', 'pass')
        post = Post.objects.create(author=user, content='Post')
        
        # Create 50 nested comments (5 levels, 10 per level)
        parent = None
        for level in range(5):
            for i in range(10):
                comment = Comment.objects.create(
                    post=post,
                    author=user,
                    content=f'Comment {level}-{i}',
                    parent=parent
                )
            parent = comment  # Next level uses last comment as parent
        
        # Count queries
        with CaptureQueriesContext(connection) as context:
            response = client.get(f'/api/posts/{post.id}/')
        
        assert response.status_code == 200
        # Should be well under 10 queries regardless of nesting depth
        assert len(context.captured_queries) < 10, \
            f"Too many queries: {len(context.captured_queries)}"
```

---

## 3. Concurrent Like Prevention Test

**File:** `posts/tests.py`

**Copilot Prompt:**
```python
# Test that concurrent like requests don't create duplicates
import pytest
from concurrent.futures import ThreadPoolExecutor
import requests

@pytest.mark.django_db(transaction=True)
class TestConcurrency:
    
    def test_no_duplicate_likes_under_concurrency(self, live_server, django_user_model):
        """10 simultaneous like requests should create exactly 1 Like"""
        
        user = django_user_model.objects.create_user('user', 'u@test.com', 'pass')
        author = django_user_model.objects.create_user('author', 'a@test.com', 'pass')
        post = Post.objects.create(author=author, content='Test')
        
        # Get auth token for user
        login_response = requests.post(
            f'{live_server.url}/api/auth/login/',
            json={'username': 'user', 'password': 'pass'}
        )
        token = login_response.json()['token']
        headers = {'Authorization': f'Bearer {token}'}
        
        # Function to send like request
        def send_like():
            return requests.post(
                f'{live_server.url}/api/posts/{post.id}/like/',
                headers=headers
            )
        
        # Send 10 concurrent requests
        with ThreadPoolExecutor(max_workers=10) as executor:
            results = list(executor.map(lambda _: send_like(), range(10)))
        
        # Count successful likes (201) vs already-liked (400)
        success_count = sum(1 for r in results if r.status_code == 201)
        already_liked_count = sum(1 for r in results if r.status_code == 400)
        
        # Exactly 1 should succeed
        assert success_count == 1
        # Rest should be rejected
        assert already_liked_count == 9
        
        # Verify only 1 Like in database
        assert Like.objects.filter(object_id=post.id).count() == 1
```

---

## 4. Run Tests

```bash
# Install pytest
pip install pytest pytest-django

# Create pytest.ini
[pytest]
DJANGO_SETTINGS_MODULE = backend.settings
python_files = tests.py test_*.py

# Run tests
pytest -v
pytest --tb=short  # Shorter tracebacks
pytest -k "leaderboard"  # Run specific tests
```
