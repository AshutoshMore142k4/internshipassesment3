# Community Feed - Playto Engineering Challenge
#Live link : https://personal-project-nu-two.vercel.app/

A full-stack community feed application with threaded discussions, a gamification system, and a dynamic leaderboard.

## 🚀 Tech Stack

**Backend:**
- Django 5.0
- Django REST Framework
- PostgreSQL
- django-mptt (for efficient nested comments)

**Frontend:**
- React 18
- TypeScript
- Vite
- Tailwind CSS
- shadcn-ui components

**DevOps:**
- Docker & Docker Compose
- PostgreSQL 15

## 📋 Features

- **Feed System:** Display text posts with author information and like counts
- **Threaded Comments:** Nested comment system (Reddit-style) using MPTT for efficient querying
- **Gamification:** 
  - Post likes = 5 karma points
  - Comment likes = 1 karma point
- **Leaderboard:** Top 5 users by karma earned in the last 24 hours (calculated dynamically)
- **Optimized Queries:** No N+1 queries with proper prefetching
- **Race Condition Handling:** Database-level constraints prevent duplicate likes

## 🏃 Quick Start

### Using Docker (Recommended)

1. **Clone the repository**
   ```bash
   git clone https://github.com/AshutoshMore142k4/personal-project.git
   cd personal-project
   ```

2. **Start all services**
   ```bash
   docker-compose up --build
   ```

3. **Create a superuser (in another terminal)**
   ```bash
   docker-compose exec backend python manage.py createsuperuser
   ```

4. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:8000/api
   - Admin Panel: http://localhost:8000/admin

### Local Development (Without Docker)

#### Backend Setup

1. **Navigate to backend directory**
   ```bash
   cd django-backend
   ```

2. **Create virtual environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env and set USE_SQLITE=True for local development
   ```

5. **Run migrations**
   ```bash
   python manage.py migrate
   python manage.py createsuperuser
   ```

6. **Start the server**
   ```bash
   python manage.py runserver
   ```

#### Frontend Setup

1. **Navigate to root directory**
   ```bash
   cd ..
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

## 🧪 Running Tests

```bash
cd django-backend
python manage.py test community
```

Tests cover:
- Leaderboard karma calculation
- Race condition handling on likes
- Nested comment tree structure
- API endpoints

## 📚 API Endpoints

### Posts
- `GET /api/posts/` - List all posts
- `POST /api/posts/` - Create a post (authenticated)
- `GET /api/posts/{id}/` - Get post detail with nested comments
- `POST /api/posts/{id}/like/` - Like a post
- `POST /api/posts/{id}/unlike/` - Unlike a post

### Comments
- `GET /api/comments/` - List comments
- `POST /api/comments/` - Create a comment
- `POST /api/comments/{id}/like/` - Like a comment
- `POST /api/comments/{id}/unlike/` - Unlike a comment

### Leaderboard
- `GET /api/leaderboard/` - Get top 5 users by karma (last 24h)

### Users
- `GET /api/users/` - List users
- `GET /api/users/{id}/` - Get user details

## 📖 Documentation

See [EXPLAINER.md](django-backend/EXPLAINER.md) for detailed technical explanations:
- How nested comments are implemented
- The leaderboard calculation query
- AI assistance and debugging

## 🔧 Project Structure

```
.
├── django-backend/          # Django REST API
│   ├── backend/            # Project settings
│   ├── community/          # Main app
│   │   ├── models.py       # Database models
│   │   ├── serializers.py  # DRF serializers
│   │   ├── views.py        # API views
│   │   └── tests.py        # Test cases
│   ├── Dockerfile
│   └── requirements.txt
├── src/                    # React frontend
├── docker-compose.yml      # Docker orchestration
└── README.md
```

## 🚀 Deployment

The application can be deployed using:
- Railway (PostgreSQL + Django)
- Vercel (Frontend)
- Heroku
- DigitalOcean App Platform

Set the following environment variables in production:
- `SECRET_KEY` - Django secret key
- `DEBUG=False`
- `ALLOWED_HOSTS` - Your domain
- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` - PostgreSQL credentials
- `CORS_ALLOWED_ORIGINS` - Frontend URL

## 👨‍💻 Development Notes

- Uses MPTT for efficient comment tree queries
- Database-level unique constraints prevent race conditions
- Karma is calculated dynamically from Like records
- All queries optimized with select_related and prefetch_related

## 📝 License

MIT
