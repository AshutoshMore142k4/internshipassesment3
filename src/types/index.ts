// ============================================
// COMMUNITY FEED TYPE DEFINITIONS
// ============================================

export interface User {
  id: string;
  user_id: string;
  username: string;
  avatar_url: string | null;
  created_at: string;
}

export interface Post {
  id: string;
  author_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  author?: User;
  like_count: number;
  comment_count: number;
  is_liked: boolean;
  comments?: Comment[];
}

export interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  parent_id: string | null;
  content: string;
  created_at: string;
  author?: User;
  like_count: number;
  is_liked: boolean;
  children?: Comment[];
}

export interface Like {
  id: string;
  user_id: string;
  likeable_type: 'post' | 'comment';
  likeable_id: string;
  created_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  user: User;
  karma_24h: number;
}

// API Response Types
export interface PaginatedResponse<T> {
  results: T[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface LikeResponse {
  status: 'liked' | 'unliked';
  like_count: number;
}

// API Request Types
export interface CreatePostPayload {
  content: string;
}

export interface CreateCommentPayload {
  post_id: string;
  content: string;
  parent_id?: string | null;
}
