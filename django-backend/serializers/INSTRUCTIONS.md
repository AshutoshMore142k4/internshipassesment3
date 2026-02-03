# Serializers - GitHub Copilot Instructions

Use these prompts to build DRF serializers with N+1 query prevention.

---

## 1. User Serializer

**File:** `accounts/serializers.py`

**Copilot Prompt:**
```python
# Create UserSerializer using ModelSerializer:
# Fields: id, username, avatar_url, created_at, karma_24h
# karma_24h should be a SerializerMethodField that returns the annotated value if present, else 0
# Do NOT query the database in get_karma_24h - use getattr(obj, 'karma_24h', 0)
```

---

## 2. Like Serializer

**File:** `likes/serializers.py`

**Copilot Prompt:**
```python
# Create LikeSerializer using ModelSerializer:
# Fields: id, user, content_type, object_id, created_at
# user should be read_only, set automatically from request.user
```

---

## 3. Comment Serializer (Recursive with N+1 Prevention)

**File:** `comments/serializers.py`

**Copilot Prompt:**
```python
# Create CommentSerializer using ModelSerializer:
# Fields: id, post, author, content, parent, children, like_count, is_liked, created_at
# 
# author: Use nested UserSerializer(read_only=True)
# children: SerializerMethodField for recursive nesting
# like_count: SerializerMethodField
# is_liked: SerializerMethodField
#
# CRITICAL for N+1 prevention:
# def get_children(self, obj):
#     # Use MPTT's get_children() which uses prefetched data
#     children = obj.get_children()
#     return CommentSerializer(children, many=True, context=self.context).data
#
# def get_like_count(self, obj):
#     # Use annotated value from queryset, not a new query
#     return getattr(obj, 'like_count', obj.likes.count())
#
# def get_is_liked(self, obj):
#     user = self.context.get('request').user
#     if not user.is_authenticated:
#         return False
#     # Check prefetched likes, not a new query
#     return any(like.user_id == user.id for like in obj.likes.all())
```

---

## 4. Post Serializer

**File:** `posts/serializers.py`

**Copilot Prompt:**
```python
# Create PostSerializer using ModelSerializer:
# Fields: id, author, content, like_count, comment_count, is_liked, comments, created_at, updated_at
#
# author: Nested UserSerializer(read_only=True)
# comments: SerializerMethodField - return top-level comments only (parent=None)
# like_count: SerializerMethodField using annotated value
# comment_count: SerializerMethodField using annotated value
# is_liked: SerializerMethodField checking prefetched likes
#
# def get_comments(self, obj):
#     # Only get root comments, children are handled recursively
#     root_comments = [c for c in obj.comments.all() if c.parent_id is None]
#     return CommentSerializer(root_comments, many=True, context=self.context).data
```

---

## 5. Leaderboard Serializer

**File:** `leaderboard/serializers.py`

**Copilot Prompt:**
```python
# Create LeaderboardEntrySerializer:
# Fields: rank, user, karma_24h
#
# rank: SerializerMethodField
# user: Nested UserSerializer
# karma_24h: IntegerField from annotated queryset
#
# def get_rank(self, obj):
#     # Rank is determined by position in ordered queryset
#     return self.context.get('rank', 0)
```

---

## Verification Checklist

Test serializers with Django Debug Toolbar to verify no N+1 queries:

```python
from posts.serializers import PostSerializer

# This should trigger < 10 queries for a post with 50 comments
post = Post.objects.prefetch_related(...).get(id=1)
serializer = PostSerializer(post, context={'request': request})
data = serializer.data
```
