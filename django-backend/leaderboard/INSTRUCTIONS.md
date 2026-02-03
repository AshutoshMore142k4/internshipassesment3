# Leaderboard - GitHub Copilot Instructions

This is the MOST COMPLEX part. Copilot often struggles here - verify every line!

---

## Leaderboard API View

**File:** `leaderboard/views.py`

**Copilot Prompt:**
```python
# Create LeaderboardAPIView that returns top 5 users by karma earned in last 24 hours
# Karma rules:
#   - 1 like received on a POST = 5 karma
#   - 1 like received on a COMMENT = 1 karma
# 
# CRITICAL: Calculate karma dynamically from Like model's created_at field
# Do NOT store karma in a database field
#
# Implementation:
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.utils import timezone
from datetime import timedelta
from django.db.models import Count, Sum, Case, When, IntegerField, Value, Q
from django.contrib.contenttypes.models import ContentType

class LeaderboardAPIView(APIView):
    permission_classes = [AllowAny]
    
    def get(self, request):
        cutoff = timezone.now() - timedelta(hours=24)
        
        # Get content types for filtering
        post_ct = ContentType.objects.get_for_model(Post)
        comment_ct = ContentType.objects.get_for_model(Comment)
        
        # Calculate karma for each user
        # This query finds all users who received likes on their content in last 24h
        leaderboard = User.objects.annotate(
            # Count post likes (5 karma each)
            post_karma=Count(
                'posts__likes',
                filter=Q(posts__likes__created_at__gte=cutoff)
            ) * 5,
            # Count comment likes (1 karma each)
            comment_karma=Count(
                'comments__likes',
                filter=Q(comments__likes__created_at__gte=cutoff)
            ),
        ).annotate(
            karma_24h=F('post_karma') + F('comment_karma')
        ).filter(
            karma_24h__gt=0
        ).order_by('-karma_24h')[:5]
        
        # Serialize with rank
        result = []
        for rank, user in enumerate(leaderboard, start=1):
            result.append({
                'rank': rank,
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'avatar_url': user.avatar_url,
                },
                'karma_24h': user.karma_24h,
            })
        
        return Response(result)
```

---

## Alternative: Raw SQL Version

**If ORM is too slow, use raw SQL:**

```python
# Copilot Prompt:
# Create leaderboard query using raw SQL for performance:
#
# SELECT 
#     u.id,
#     u.username,
#     COALESCE(post_karma.karma, 0) * 5 + COALESCE(comment_karma.karma, 0) as karma_24h
# FROM accounts_customuser u
# LEFT JOIN (
#     SELECT p.author_id, COUNT(l.id) as karma
#     FROM posts_post p
#     JOIN likes_like l ON l.content_type_id = %s AND l.object_id = p.id
#     WHERE l.created_at >= %s
#     GROUP BY p.author_id
# ) post_karma ON post_karma.author_id = u.id
# LEFT JOIN (
#     SELECT c.author_id, COUNT(l.id) as karma
#     FROM comments_comment c
#     JOIN likes_like l ON l.content_type_id = %s AND l.object_id = c.id
#     WHERE l.created_at >= %s
#     GROUP BY c.author_id
# ) comment_karma ON comment_karma.author_id = u.id
# WHERE COALESCE(post_karma.karma, 0) * 5 + COALESCE(comment_karma.karma, 0) > 0
# ORDER BY karma_24h DESC
# LIMIT 5
```

---

## Verification Checklist

Test the leaderboard calculation:

```python
# Create test data
from django.utils import timezone
from datetime import timedelta

user1 = User.objects.create_user('test1', 'test1@test.com', 'pass')
user2 = User.objects.create_user('test2', 'test2@test.com', 'pass')

# Create posts and likes
post = Post.objects.create(author=user1, content='Test')

# Add 2 likes to user1's post (should = 10 karma)
Like.objects.create(user=user2, content_object=post)

# Verify leaderboard shows user1 with 10 karma
# response = client.get('/api/leaderboard/')
# assert response.data[0]['karma_24h'] == 10
```

---

## Common Copilot Mistakes to Fix

1. **Counting user's own likes instead of received likes**
   - Wrong: `Count('likes')` - counts likes user GAVE
   - Right: `Count('posts__likes')` - counts likes on user's posts

2. **Missing time filter**
   - Wrong: `Count('posts__likes')`
   - Right: `Count('posts__likes', filter=Q(posts__likes__created_at__gte=cutoff))`

3. **Wrong multiplication**
   - Wrong: `Count(...) * 5` inside annotate (doesn't work)
   - Right: Annotate counts first, then use F() expressions to multiply
