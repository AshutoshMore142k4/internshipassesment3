# Django Backend - Community Feed API

RESTful API for the Community Feed application built with Django and Django REST Framework.

## 🏗️ Architecture

- **Framework:** Django 5.0 + Django REST Framework
- **Database:** PostgreSQL (production) / SQLite (development)
- **Comment System:** django-mptt for efficient nested comments
- **Authentication:** Session-based authentication

## 📁 Project Structure

```
django-backend/
├── backend/              # Project settings
│   ├── settings.py      # Django configuration
│   ├── urls.py          # Root URL configuration
│   └── wsgi.py / asgi.py
├── community/           # Main application
│   ├── models.py        # Database models (User, Post, Comment, Like)
│   ├── serializers.py   # DRF serializers
│   ├── views.py         # API ViewSets
│   ├── urls.py          # API routes
│   ├── admin.py         # Admin interface
│   └── tests.py         # Test cases
├── manage.py            # Django management script
└── requirements.txt     # Python dependencies
```

## 🚀 Quick Start

### Using Docker

```bash
docker-compose up backend
```

### Local Development

1. **Create virtual environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # Windows: venv\Scripts\activate
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Set up environment**
   ```bash
   cp .env.example .env
   # Edit .env and set USE_SQLITE=True for local dev
   ```

4. **Run migrations**
   ```bash
   python manage.py migrate
   ```

5. **Create superuser**
   ```bash
   python manage.py createsuperuser
   ```

6. **Run server**
   ```bash
   python manage.py runserver
   ```

## 🧪 Running Tests

```bash
python manage.py test community
```

Test coverage includes:
- ✅ Leaderboard karma calculation
- ✅ Race condition handling on likes
- ✅ MPTT comment tree structure
- ✅ API endpoint functionality

## 📊 Database Models

### User
Custom user model with karma tracking:
- `username`, `email`, `password` (standard fields)
- `bio` - User biography
- `get_karma_last_24h()` - Dynamically calculates karma

### Post
Text posts in the feed:
- `author` - ForeignKey to User
- `content` - Post text
- `likes` - Generic relation to Like model

### Comment (MPTT)
Threaded comments using Modified Preorder Tree Traversal:
- `post` - ForeignKey to Post
- `author` - ForeignKey to User
- `parent` - TreeForeignKey (self-referential)
- `content` - Comment text
- `level`, `lft`, `rght`, `tree_id` - MPTT fields

### Like
Generic like system for Posts and Comments:
- `user` - Who liked
- `content_type` - What type of content (Post/Comment)
- `object_id` - ID of the content
- `karma_value` - Karma awarded (5 for posts, 1 for comments)
- **Unique constraint:** (user, content_type, object_id)

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/login/` - Login
- `POST /api/auth/logout/` - Logout

### Posts
- `GET /api/posts/` - List all posts
- `POST /api/posts/` - Create post (auth required)
- `GET /api/posts/{id}/` - Get post with nested comments
- `PUT /api/posts/{id}/` - Update post (author only)
- `DELETE /api/posts/{id}/` - Delete post (author only)
- `POST /api/posts/{id}/like/` - Like post (auth required)
- `POST /api/posts/{id}/unlike/` - Unlike post (auth required)

### Comments
- `GET /api/comments/` - List comments (supports `?post=<id>` filter)
- `POST /api/comments/` - Create comment (auth required)
- `PUT /api/comments/{id}/` - Update comment (author only)
- `DELETE /api/comments/{id}/` - Delete comment (author only)
- `POST /api/comments/{id}/like/` - Like comment (auth required)
- `POST /api/comments/{id}/unlike/` - Unlike comment (auth required)

### Users
- `GET /api/users/` - List users
- `GET /api/users/{id}/` - Get user details with karma

### Leaderboard
- `GET /api/leaderboard/` - Top 5 users by karma (last 24h)

## 🎯 Key Features

### 1. N+1 Query Prevention

Posts with comments are loaded efficiently:
```python
Post.objects.select_related('author').prefetch_related(
    Prefetch('comments', 
        queryset=Comment.objects.select_related('author')
            .prefetch_related('likes')
            .annotate(like_count=Count('likes'))
    ),
    'likes'
).annotate(like_count=Count('likes'))
```

**Result:** 50 nested comments load in ~3 queries instead of 50+

### 2. Race Condition Handling

Likes use database-level constraints:
```python
class Like(models.Model):
    class Meta:
        unique_together = ['user', 'content_type', 'object_id']
```

Combined with `get_or_create()` in an atomic transaction prevents duplicate likes.

### 3. Dynamic Karma Calculation

Karma is NOT stored as a field - it's calculated from Like history:
```python
def get_karma_last_24h(self):
    time_threshold = timezone.now() - timedelta(hours=24)
    return Like.objects.filter(
        Q(post__author=self) | Q(comment__author=self),
        created_at__gte=time_threshold
    ).aggregate(total_karma=Sum('karma_value'))['total_karma'] or 0
```

**Benefits:**
- Always accurate
- Flexible time ranges
- Audit trail

## 🔧 Configuration

### Environment Variables

```bash
# Django
SECRET_KEY=your-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# Database
DB_NAME=community_db
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=db
DB_PORT=5432
USE_SQLITE=False  # Set to True for local dev

# CORS
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

## 🛠️ Admin Interface

Access the Django admin at `/admin/` to:
- Manage users, posts, comments, likes
- View karma calculations
- Inspect MPTT tree structure

## 📈 Performance Considerations

### Indexes
Strategic indexes on:
- `created_at` (for feed ordering)
- `author` (for user content)
- `post, tree_id, lft` (for MPTT queries)

### Query Optimization
- `select_related()` for ForeignKey joins
- `prefetch_related()` for reverse relations
- `annotate()` for aggregations
- Database-level constraints for data integrity

## 🐛 Common Issues

**Issue:** ModuleNotFoundError: mptt
```bash
pip install django-mptt
```

**Issue:** Database connection error
- Check PostgreSQL is running
- Verify .env credentials
- Or set `USE_SQLITE=True`

**Issue:** Migrations conflict
```bash
python manage.py migrate --run-syncdb
```

## 📚 Additional Resources

- [Django Documentation](https://docs.djangoproject.com/)
- [DRF Documentation](https://www.django-rest-framework.org/)
- [django-mptt Documentation](https://django-mptt.readthedocs.io/)
- [EXPLAINER.md](./EXPLAINER.md) - Technical deep dive

djangorestframework>=3.14
django-cors-headers>=4.0
django-mptt>=0.14
psycopg2-binary>=2.9
python-decouple>=3.8
```
