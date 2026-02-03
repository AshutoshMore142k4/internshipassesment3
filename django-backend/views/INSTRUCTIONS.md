# Views - GitHub Copilot Instructions

Use these prompts to build ViewSets with optimized queries and atomic transactions.

---

## 1. Post ViewSet

**File:** `posts/views.py`

**Copilot Prompt:**
```python
# Create PostViewSet using ModelViewSet:
# - queryset: Post.objects.all()
# - serializer_class: PostSerializer
# - permission_classes: IsAuthenticatedOrReadOnly
#
# Override get_queryset() to optimize queries:
# def get_queryset(self):
#     return Post.objects.select_related('author').prefetch_related(
#         Prefetch('comments', 
#             queryset=Comment.objects.select_related('author')
#                 .prefetch_related('likes', 'children')
#                 .annotate(like_count=Count('likes', distinct=True))
#         ),
#         'likes'
#     ).annotate(
#         like_count=Count('likes', distinct=True),
#         comment_count=Count('comments', distinct=True)
#     ).order_by('-created_at')
#
# Override perform_create to set author:
# def perform_create(self, serializer):
#     serializer.save(author=self.request.user)
```

---

## 2. Like Action with Race Condition Protection

**File:** Add to `posts/views.py`

**Copilot Prompt:**
```python
# Add @action decorator for like endpoint on PostViewSet:
# @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
# def like(self, request, pk=None):
#     post = self.get_object()
#     
#     # CRITICAL: Use atomic transaction with select_for_update to prevent race conditions
#     from django.db import transaction, IntegrityError
#     from django.contrib.contenttypes.models import ContentType
#     
#     try:
#         with transaction.atomic():
#             content_type = ContentType.objects.get_for_model(Post)
#             like, created = Like.objects.select_for_update().get_or_create(
#                 user=request.user,
#                 content_type=content_type,
#                 object_id=post.id
#             )
#             
#             if not created:
#                 # Already liked - could toggle unlike here
#                 like.delete()
#                 return Response({'status': 'unliked', 'like_count': post.likes.count()})
#                 
#         return Response({'status': 'liked', 'like_count': post.likes.count()}, status=201)
#     except IntegrityError:
#         return Response({'error': 'Duplicate like attempt'}, status=400)
```

---

## 3. Comment ViewSet

**File:** `comments/views.py`

**Copilot Prompt:**
```python
# Create CommentViewSet using ModelViewSet:
# - queryset: Comment.objects.all()
# - serializer_class: CommentSerializer
# - permission_classes: IsAuthenticatedOrReadOnly
#
# Override get_queryset() for optimized tree loading:
# def get_queryset(self):
#     return Comment.objects.select_related('author').prefetch_related(
#         'likes',
#         Prefetch('children', queryset=Comment.objects.select_related('author').prefetch_related('likes'))
#     ).annotate(like_count=Count('likes', distinct=True))
#
# Add like action similar to PostViewSet
# Add filter by post_id for nested route: /posts/{post_id}/comments/
```

---

## 4. Nested Comments Router

**File:** `posts/views.py` or `urls.py`

**Copilot Prompt:**
```python
# Create nested route for comments under posts:
# Use drf-nested-routers or manual filtering:
#
# @action(detail=True, methods=['get'])
# def comments(self, request, pk=None):
#     post = self.get_object()
#     comments = Comment.objects.filter(post=post, parent=None) \
#         .select_related('author') \
#         .prefetch_related('likes', 'children__author', 'children__likes') \
#         .annotate(like_count=Count('likes', distinct=True))
#     
#     serializer = CommentSerializer(comments, many=True, context={'request': request})
#     return Response(serializer.data)
```

---

## 5. Authentication Views

**File:** `accounts/views.py`

**Copilot Prompt:**
```python
# Create auth endpoints using DRF:
#
# class LoginView(APIView):
#     def post(self, request):
#         # Validate username/password, return JWT or Token
#         pass
#
# class RegisterView(APIView):
#     def post(self, request):
#         # Create user, return token
#         pass
#
# class MeView(APIView):
#     permission_classes = [IsAuthenticated]
#     def get(self, request):
#         serializer = UserSerializer(request.user)
#         return Response(serializer.data)
#
# Consider using djangorestframework-simplejwt for JWT auth
```

---

## Verification Checklist

Use Django Debug Toolbar to verify query counts:

```python
# A post with 50 nested comments should use < 10 queries
# Install: pip install django-debug-toolbar

# Test concurrency:
# Use threading to send 10 simultaneous like requests
# Verify only 1 Like object is created
```
