# Docker Setup - GitHub Copilot Instructions

---

## Dockerfile for Django

**File:** `Dockerfile`

**Copilot Prompt:**
```dockerfile
# Create multi-stage Dockerfile for Django production:
FROM python:3.11-slim as builder

WORKDIR /app

# Install build dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip wheel --no-cache-dir --no-deps --wheel-dir /app/wheels -r requirements.txt

# Production stage
FROM python:3.11-slim

WORKDIR /app

# Install runtime dependencies
RUN apt-get update && apt-get install -y libpq5 && rm -rf /var/lib/apt/lists/*

# Copy wheels from builder
COPY --from=builder /app/wheels /wheels
RUN pip install --no-cache /wheels/*

# Copy application
COPY . .

# Collect static files
RUN python manage.py collectstatic --noinput

# Run with gunicorn
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "backend.wsgi:application"]
```

---

## Docker Compose

**File:** `docker-compose.yml`

**Copilot Prompt:**
```yaml
# Create docker-compose with Django, PostgreSQL, and React frontend:
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    volumes:
      - postgres_data:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: community_feed
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5

  backend:
    build: .
    command: python manage.py runserver 0.0.0.0:8000
    volumes:
      - .:/app
    ports:
      - "8000:8000"
    environment:
      - DEBUG=True
      - DATABASE_URL=postgres://postgres:postgres@db:5432/community_feed
    depends_on:
      db:
        condition: service_healthy

  frontend:
    build: ../frontend
    ports:
      - "5173:5173"
    environment:
      - VITE_API_URL=http://localhost:8000/api
    depends_on:
      - backend

volumes:
  postgres_data:
```

---

## Development Script

**File:** `scripts/dev.sh`

**Copilot Prompt:**
```bash
#!/bin/bash
# Development setup script

# Start PostgreSQL
docker-compose up -d db

# Wait for DB
echo "Waiting for PostgreSQL..."
sleep 5

# Run migrations
python manage.py migrate

# Create superuser (if not exists)
python manage.py shell -c "
from django.contrib.auth import get_user_model
User = get_user_model()
if not User.objects.filter(username='admin').exists():
    User.objects.create_superuser('admin', 'admin@example.com', 'admin123')
    print('Superuser created: admin/admin123')
"

# Start Django
python manage.py runserver
```

---

## Production Requirements

**File:** `requirements.txt`

```txt
django>=4.2,<5.0
djangorestframework>=3.14
django-cors-headers>=4.0
django-mptt>=0.14
djangorestframework-simplejwt>=5.3
psycopg2-binary>=2.9
gunicorn>=21.0
python-decouple>=3.8
whitenoise>=6.5
```

---

## Environment Template

**File:** `.env.example`

```env
# Django
DEBUG=False
SECRET_KEY=change-this-in-production
ALLOWED_HOSTS=localhost,127.0.0.1,your-domain.com

# Database
DATABASE_URL=postgres://user:pass@localhost:5432/community_feed

# CORS
CORS_ALLOWED_ORIGINS=http://localhost:5173,https://your-frontend.com

# JWT
JWT_EXPIRATION_HOURS=24
```
