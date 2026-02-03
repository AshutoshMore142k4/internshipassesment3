// ============================================
// COMMUNITY FEED TYPE DEFINITIONS
// These interfaces match the expected Django API responses
// ============================================

export interface User {
  id: number;
  username: string;
  email?: string;
  avatar_url?: string;
  karma_24h?: number;
  total_karma?: number;
  created_at: string;
}

export interface Like {
  id: number;
  user: number;
  user_details?: User;
  content_type: 'post' | 'comment';
  object_id: number;
  created_at: string;
}

export interface Comment {
  id: number;
  post: number;
  author: User;
  content: string;
  parent: number | null;
  children: Comment[];
  like_count: number;
  is_liked: boolean;
  created_at: string;
  updated_at?: string;
  depth?: number;
}

export interface Post {
  id: number;
  author: User;
  content: string;
  like_count: number;
  comment_count: number;
  is_liked: boolean;
  comments?: Comment[];
  created_at: string;
  updated_at?: string;
}

export interface LeaderboardEntry {
  rank: number;
  user: User;
  karma_24h: number;
}

// API Response Types
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiError {
  error: string;
  detail?: string;
  status?: number;
}

export interface LikeResponse {
  status: 'liked' | 'unliked';
  like_count: number;
}

// Form Types
export interface CreatePostPayload {
  content: string;
}

export interface CreateCommentPayload {
  post: number;
  content: string;
  parent?: number | null;
}
