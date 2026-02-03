// ============================================
// API SERVICE LAYER
// Connects React frontend to Django REST API
// Configure DJANGO_API_URL in .env file
// ============================================

import {
  Post,
  Comment,
  User,
  LeaderboardEntry,
  PaginatedResponse,
  LikeResponse,
  CreatePostPayload,
  CreateCommentPayload,
} from '@/types';

// Base URL - Configure this in .env as VITE_API_URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

// Helper for authenticated requests
const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem('auth_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// Generic fetch wrapper with error handling
async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.detail || `API Error: ${response.status}`);
  }

  return response.json();
}

// ============================================
// POSTS API
// ============================================

export const postsApi = {
  // Get paginated posts feed
  getAll: (page = 1, limit = 10): Promise<PaginatedResponse<Post>> =>
    apiFetch(`/posts/?page=${page}&limit=${limit}`),

  // Get single post with nested comments
  getById: (id: number): Promise<Post> =>
    apiFetch(`/posts/${id}/`),

  // Create new post
  create: (data: CreatePostPayload): Promise<Post> =>
    apiFetch('/posts/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Update post
  update: (id: number, data: Partial<CreatePostPayload>): Promise<Post> =>
    apiFetch(`/posts/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Delete post
  delete: (id: number): Promise<void> =>
    apiFetch(`/posts/${id}/`, { method: 'DELETE' }),

  // Like/unlike post (toggles)
  like: (id: number): Promise<LikeResponse> =>
    apiFetch(`/posts/${id}/like/`, { method: 'POST' }),
};

// ============================================
// COMMENTS API
// ============================================

export const commentsApi = {
  // Get comments for a post (tree structure)
  getByPost: (postId: number): Promise<Comment[]> =>
    apiFetch(`/posts/${postId}/comments/`),

  // Create comment (with optional parent for threading)
  create: (data: CreateCommentPayload): Promise<Comment> =>
    apiFetch('/comments/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Update comment
  update: (id: number, content: string): Promise<Comment> =>
    apiFetch(`/comments/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    }),

  // Delete comment
  delete: (id: number): Promise<void> =>
    apiFetch(`/comments/${id}/`, { method: 'DELETE' }),

  // Like/unlike comment
  like: (id: number): Promise<LikeResponse> =>
    apiFetch(`/comments/${id}/like/`, { method: 'POST' }),
};

// ============================================
// LEADERBOARD API
// ============================================

export const leaderboardApi = {
  // Get top 5 users by 24h karma
  getTop: (): Promise<LeaderboardEntry[]> =>
    apiFetch('/leaderboard/'),
};

// ============================================
// AUTH API
// ============================================

export const authApi = {
  // Login
  login: (username: string, password: string): Promise<{ token: string; user: User }> =>
    apiFetch('/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  // Register
  register: (username: string, email: string, password: string): Promise<{ token: string; user: User }> =>
    apiFetch('/auth/register/', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    }),

  // Get current user
  me: (): Promise<User> =>
    apiFetch('/auth/me/'),

  // Logout (clear local storage)
  logout: () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
  },
};

// ============================================
// USER API
// ============================================

export const usersApi = {
  // Get user profile
  getById: (id: number): Promise<User> =>
    apiFetch(`/users/${id}/`),

  // Get user's posts
  getPosts: (id: number): Promise<Post[]> =>
    apiFetch(`/users/${id}/posts/`),
};
