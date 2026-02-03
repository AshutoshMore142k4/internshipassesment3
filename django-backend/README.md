# Django Backend Instructions for GitHub Copilot

This folder contains placeholder instructions for building the Django REST Framework backend.
Fill these files using GitHub Copilot with the prompts provided in each INSTRUCTIONS.md file.

## Structure

```
django-backend/
├── README.md                    # This file
├── models/
│   └── INSTRUCTIONS.md          # Database models (User, Post, Comment, Like)
├── serializers/
│   └── INSTRUCTIONS.md          # DRF serializers with N+1 prevention
├── views/
│   └── INSTRUCTIONS.md          # ViewSets with atomic transactions
├── urls/
│   └── INSTRUCTIONS.md          # URL routing configuration
├── leaderboard/
│   └── INSTRUCTIONS.md          # 24h karma calculation logic
├── tests/
│   └── INSTRUCTIONS.md          # Test cases for concurrency & queries
└── docker/
    └── INSTRUCTIONS.md          # Docker compose setup
```

## Quick Setup

1. Create Django project: `django-admin startproject backend`
2. Create apps: `python manage.py startapp posts`, `comments`, `leaderboard`
3. Follow instructions in each folder to implement with Copilot
4. Run migrations: `python manage.py makemigrations && migrate`
5. Start server: `python manage.py runserver`

## Environment Variables

Create `.env` file in Django project root:

```env
DEBUG=True
SECRET_KEY=your-secret-key
DATABASE_URL=postgres://user:pass@localhost:5432/community_feed
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

## Requirements

```txt
django>=4.2
djangorestframework>=3.14
django-cors-headers>=4.0
django-mptt>=0.14
psycopg2-binary>=2.9
python-decouple>=3.8
```
