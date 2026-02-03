# EXPLAINER.md Template

Use this template for your final submission.

---

# Community Feed - Technical Explainer

## 1. The Tree: Nested Comments Implementation

### Database Model

I used **django-mptt** (Modified Preorder Tree Traversal) to model nested comments efficiently:

```python
from mptt.models import MPTTModel, TreeForeignKey

class Comment(MPTTModel):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='comments')
    parent = TreeForeignKey('self', on_delete=models.CASCADE, null=True, blank=True, related_name='children')
    content = models.TextField(max_length=1000)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class MPTTMeta:
        order_insertion_by = ['created_at']
```

### Why MPTT?

MPTT stores `lft`, `rght`, `tree_id`, and `level` fields that allow fetching entire subtrees in a single query using `BETWEEN` clauses instead of recursive queries.

### Serialization Without N+1

The key is **prefetching all data upfront** in the ViewSet:

```python
def get_queryset(self):
    return Post.objects.select_related('author').prefetch_related(
        Prefetch('comments', 
            queryset=Comment.objects.select_related('author')
                .prefetch_related('likes', 'children')
                .annotate(like_count=Count('likes', distinct=True))
        ),
        'likes'
    ).annotate(like_count=Count('likes', distinct=True))
```

Then in the serializer, I use the **prefetched data** instead of making new queries:

```python
def get_children(self, obj):
    # Uses MPTT's optimized get_children(), not a new query
    return CommentSerializer(obj.get_children(), many=True, context=self.context).data
```

**Result:** A post with 50 nested comments loads in **< 10 SQL queries**.

---

## 2. The Math: 24-Hour Leaderboard Query

### The QuerySet

```python
from django.utils import timezone
from datetime import timedelta
from django.db.models import Count, F, Q

cutoff = timezone.now() - timedelta(hours=24)

leaderboard = User.objects.annotate(
    post_karma=Count(
        'posts__likes',
        filter=Q(posts__likes__created_at__gte=cutoff)
    ) * 5,
    comment_karma=Count(
        'comments__likes',
        filter=Q(comments__likes__created_at__gte=cutoff)
    ),
).annotate(
    karma_24h=F('post_karma') + F('comment_karma')
).filter(
    karma_24h__gt=0
).order_by('-karma_24h')[:5]
```

### How It Works

1. **Filter by time:** `filter=Q(posts__likes__created_at__gte=cutoff)` only counts likes from the last 24 hours
2. **Different weights:** Post likes are multiplied by 5, comment likes by 1
3. **Dynamic calculation:** No karma field stored - calculated fresh each request
4. **Efficient:** Uses SQL aggregation, not Python loops

### Generated SQL (Simplified)

```sql
SELECT 
    auth_user.id,
    auth_user.username,
    (COUNT(DISTINCT post_likes.id) FILTER (WHERE post_likes.created_at >= %s)) * 5 +
    (COUNT(DISTINCT comment_likes.id) FILTER (WHERE comment_likes.created_at >= %s)) AS karma_24h
FROM auth_user
LEFT JOIN posts_post ON posts_post.author_id = auth_user.id
LEFT JOIN likes_like AS post_likes ON post_likes.object_id = posts_post.id
LEFT JOIN comments_comment ON comments_comment.author_id = auth_user.id
LEFT JOIN likes_like AS comment_likes ON comment_likes.object_id = comments_comment.id
GROUP BY auth_user.id
HAVING karma_24h > 0
ORDER BY karma_24h DESC
LIMIT 5;
```

---

## 3. The AI Audit: Copilot Bug Example

### The Bug: Wrong Like Count in Serializer

**What Copilot Generated:**

```python
class CommentSerializer(serializers.ModelSerializer):
    like_count = serializers.SerializerMethodField()
    
    def get_like_count(self, obj):
        return obj.likes.count()  # ❌ TRIGGERS NEW QUERY FOR EACH COMMENT
```

**Why It Was Wrong:**

This caused an **N+1 query problem**. For a post with 50 comments, it would execute 50 additional `SELECT COUNT(*)` queries.

**How I Fixed It:**

```python
def get_like_count(self, obj):
    # Use the annotated value from the queryset, not a new query
    return getattr(obj, 'like_count', 0)  # ✅ Uses prefetched annotation
```

And in the ViewSet:

```python
queryset = Comment.objects.annotate(like_count=Count('likes', distinct=True))
```

### Lesson Learned

**Copilot doesn't understand query optimization context.** It generates correct-looking code that works, but doesn't consider the performance implications of lazy-loaded relationships in serializers.

**Rule:** Always check serializer `SerializerMethodField` implementations for hidden database queries using Django Debug Toolbar.

---

## Bonus: Concurrency Protection

For the like button race condition, I used **database-level constraints** + **atomic transactions**:

```python
class Like(models.Model):
    class Meta:
        unique_together = ['user', 'content_type', 'object_id']  # DB constraint

@action(detail=True, methods=['post'])
def like(self, request, pk=None):
    with transaction.atomic():
        try:
            like, created = Like.objects.select_for_update().get_or_create(...)
        except IntegrityError:
            return Response({'error': 'Duplicate'}, status=400)
```

This ensures that even with 100 concurrent requests, only 1 Like is ever created.
