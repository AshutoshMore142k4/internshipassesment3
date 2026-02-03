# Models - GitHub Copilot Instructions

Use these prompts sequentially to build the database models.

---

## 1. User Model Extension

**File:** `accounts/models.py`

**Copilot Prompt:**
```python
# Extend Django AbstractUser to create CustomUser model
# Add fields:
# - avatar_url: URLField, optional, for profile pictures
# - created_at: DateTimeField with auto_now_add
# Do NOT add karma fields - karma is calculated dynamically
# Use AUTH_USER_MODEL = 'accounts.CustomUser' in settings.py
```

---

## 2. Post Model

**File:** `posts/models.py`

**Copilot Prompt:**
```python
# Create Post model with:
# - author: ForeignKey to CustomUser with related_name='posts'
# - content: TextField with max_length=500
# - created_at: DateTimeField with auto_now_add
# - updated_at: DateTimeField with auto_now
# Add method to get like_count using aggregation
# Add db_index=True on created_at for query performance
```

---

## 3. Comment Model with MPTT

**File:** `comments/models.py`

**Copilot Prompt:**
```python
# Install django-mptt first: pip install django-mptt
# Create Comment model inheriting from MPTTModel:
# - post: ForeignKey to Post with related_name='comments'
# - author: ForeignKey to CustomUser with related_name='comments'
# - parent: TreeForeignKey to 'self', null=True, blank=True, related_name='children'
# - content: TextField with max_length=1000
# - created_at: DateTimeField with auto_now_add
# Add MPTTMeta class with order_insertion_by = ['created_at']
# Add db_index on (post, parent) for efficient tree queries
```

---

## 4. Like Model with Generic Relations

**File:** `likes/models.py`

**Copilot Prompt:**
```python
# Create Like model using Django ContentType framework:
# - user: ForeignKey to CustomUser with related_name='likes'
# - content_type: ForeignKey to ContentType
# - object_id: PositiveIntegerField
# - content_object: GenericForeignKey('content_type', 'object_id')
# - created_at: DateTimeField with auto_now_add for 24h leaderboard
# 
# CRITICAL: Add Meta class with:
#   unique_together = ['user', 'content_type', 'object_id']  # Prevents double-likes
#   indexes = [models.Index(fields=['-created_at'])]  # For leaderboard queries
```

---

## 5. Add GenericRelation to Post and Comment

**File:** Update `posts/models.py` and `comments/models.py`

**Copilot Prompt:**
```python
# Add to Post model:
from django.contrib.contenttypes.fields import GenericRelation
likes = GenericRelation('likes.Like', related_query_name='post')

# Add to Comment model:
likes = GenericRelation('likes.Like', related_query_name='comment')
```

---

## Verification Checklist

After implementing, verify with Django shell:

```python
# Test unique constraint
from posts.models import Post
from likes.models import Like
post = Post.objects.first()
Like.objects.create(user=user, content_object=post)
Like.objects.create(user=user, content_object=post)  # Should raise IntegrityError

# Test MPTT
from comments.models import Comment
comment = Comment.objects.first()
comment.get_descendants()  # Should work in 1 query
```
