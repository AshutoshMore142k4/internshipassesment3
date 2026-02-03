# URL Routing - GitHub Copilot Instructions

---

## Main Project URLs

**File:** `backend/urls.py`

**Copilot Prompt:**
```python
# Configure main URL routing with DRF router:
from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from posts.views import PostViewSet
from comments.views import CommentViewSet
from leaderboard.views import LeaderboardAPIView
from accounts.views import LoginView, RegisterView, MeView

router = DefaultRouter()
router.register(r'posts', PostViewSet, basename='post')
router.register(r'comments', CommentViewSet, basename='comment')

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include(router.urls)),
    path('api/leaderboard/', LeaderboardAPIView.as_view(), name='leaderboard'),
    path('api/auth/login/', LoginView.as_view(), name='login'),
    path('api/auth/register/', RegisterView.as_view(), name='register'),
    path('api/auth/me/', MeView.as_view(), name='me'),
]
```

---

## CORS Configuration

**File:** `backend/settings.py`

**Copilot Prompt:**
```python
# Add django-cors-headers configuration:
# pip install django-cors-headers

INSTALLED_APPS = [
    # ... other apps
    'corsheaders',
    'rest_framework',
    'mptt',
    'accounts',
    'posts',
    'comments',
    'likes',
    'leaderboard',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',  # Must be first
    # ... other middleware
]

# Development settings
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",  # Vite dev server
    "http://localhost:3000",
]

# Or for development: CORS_ALLOW_ALL_ORIGINS = True
```

---

## REST Framework Settings

**File:** `backend/settings.py`

**Copilot Prompt:**
```python
# Configure DRF settings:
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticatedOrReadOnly',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 10,
}
```
