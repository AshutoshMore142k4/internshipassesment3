// ============================================
// API SERVICE LAYER - LOVABLE CLOUD
// ============================================

import { supabase } from '@/integrations/supabase/client';
import { Post, Comment, User, LeaderboardEntry, LikeResponse, CreatePostPayload, CreateCommentPayload } from '@/types';

// ============================================
// HELPER FUNCTIONS
// ============================================

const buildCommentTree = (comments: Comment[]): Comment[] => {
  const map = new Map<string, Comment>();
  const roots: Comment[] = [];

  // Initialize all comments with empty children array
  comments.forEach(comment => {
    map.set(comment.id, { ...comment, children: [] });
  });

  // Build the tree
  comments.forEach(comment => {
    const node = map.get(comment.id)!;
    if (comment.parent_id && map.has(comment.parent_id)) {
      map.get(comment.parent_id)!.children!.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
};

// ============================================
// PROFILES API
// ============================================

export const profilesApi = {
  getCurrent: async (): Promise<User | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error) throw error;
    return data as User;
  },

  getById: async (id: string): Promise<User> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data as User;
  },
};

// ============================================
// POSTS API
// ============================================

export const postsApi = {
  getAll: async (currentUserId?: string): Promise<Post[]> => {
    const { data: posts, error } = await supabase
      .from('posts')
      .select(`
        *,
        author:profiles!posts_author_id_fkey(*)
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Get like counts and user's likes
    const postsWithStats = await Promise.all(
      (posts || []).map(async (post) => {
        const { count: likeCount } = await supabase
          .from('likes')
          .select('*', { count: 'exact', head: true })
          .eq('likeable_type', 'post')
          .eq('likeable_id', post.id);

        const { count: commentCount } = await supabase
          .from('comments')
          .select('*', { count: 'exact', head: true })
          .eq('post_id', post.id);

        let isLiked = false;
        if (currentUserId) {
          const { data: userProfile } = await supabase
            .from('profiles')
            .select('id')
            .eq('user_id', currentUserId)
            .single();

          if (userProfile) {
            const { data: like } = await supabase
              .from('likes')
              .select('id')
              .eq('likeable_type', 'post')
              .eq('likeable_id', post.id)
              .eq('user_id', userProfile.id)
              .maybeSingle();
            isLiked = !!like;
          }
        }

        return {
          ...post,
          like_count: likeCount || 0,
          comment_count: commentCount || 0,
          is_liked: isLiked,
        } as Post;
      })
    );

    return postsWithStats;
  },

  getById: async (id: string, currentUserId?: string): Promise<Post> => {
    const { data: post, error } = await supabase
      .from('posts')
      .select(`
        *,
        author:profiles!posts_author_id_fkey(*)
      `)
      .eq('id', id)
      .single();

    if (error) throw error;

    // Get comments with authors
    const { data: comments } = await supabase
      .from('comments')
      .select(`
        *,
        author:profiles!comments_author_id_fkey(*)
      `)
      .eq('post_id', id)
      .order('created_at', { ascending: true });

    // Get like counts for comments
    const commentsWithStats = await Promise.all(
      (comments || []).map(async (comment) => {
        const { count: likeCount } = await supabase
          .from('likes')
          .select('*', { count: 'exact', head: true })
          .eq('likeable_type', 'comment')
          .eq('likeable_id', comment.id);

        let isLiked = false;
        if (currentUserId) {
          const { data: userProfile } = await supabase
            .from('profiles')
            .select('id')
            .eq('user_id', currentUserId)
            .single();

          if (userProfile) {
            const { data: like } = await supabase
              .from('likes')
              .select('id')
              .eq('likeable_type', 'comment')
              .eq('likeable_id', comment.id)
              .eq('user_id', userProfile.id)
              .maybeSingle();
            isLiked = !!like;
          }
        }

        return {
          ...comment,
          like_count: likeCount || 0,
          is_liked: isLiked,
        } as Comment;
      })
    );

    const { count: likeCount } = await supabase
      .from('likes')
      .select('*', { count: 'exact', head: true })
      .eq('likeable_type', 'post')
      .eq('likeable_id', id);

    let isLiked = false;
    if (currentUserId) {
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', currentUserId)
        .single();

      if (userProfile) {
        const { data: like } = await supabase
          .from('likes')
          .select('id')
          .eq('likeable_type', 'post')
          .eq('likeable_id', id)
          .eq('user_id', userProfile.id)
          .maybeSingle();
        isLiked = !!like;
      }
    }

    return {
      ...post,
      like_count: likeCount || 0,
      comment_count: comments?.length || 0,
      is_liked: isLiked,
      comments: buildCommentTree(commentsWithStats),
    } as Post;
  },

  create: async (data: CreatePostPayload): Promise<Post> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!profile) throw new Error('Profile not found');

    const { data: post, error } = await supabase
      .from('posts')
      .insert({
        author_id: profile.id,
        content: data.content,
      })
      .select(`
        *,
        author:profiles!posts_author_id_fkey(*)
      `)
      .single();

    if (error) throw error;

    return {
      ...post,
      like_count: 0,
      comment_count: 0,
      is_liked: false,
    } as Post;
  },

  delete: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  like: async (id: string): Promise<LikeResponse> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!profile) throw new Error('Profile not found');

    // Check if already liked
    const { data: existingLike } = await supabase
      .from('likes')
      .select('id')
      .eq('user_id', profile.id)
      .eq('likeable_type', 'post')
      .eq('likeable_id', id)
      .maybeSingle();

    if (existingLike) {
      // Unlike
      await supabase
        .from('likes')
        .delete()
        .eq('id', existingLike.id);

      const { count } = await supabase
        .from('likes')
        .select('*', { count: 'exact', head: true })
        .eq('likeable_type', 'post')
        .eq('likeable_id', id);

      return { status: 'unliked', like_count: count || 0 };
    } else {
      // Like
      const { error } = await supabase
        .from('likes')
        .insert({
          user_id: profile.id,
          likeable_type: 'post',
          likeable_id: id,
        });

      if (error) {
        if (error.code === '23505') {
          throw new Error('Already liked');
        }
        throw error;
      }

      const { count } = await supabase
        .from('likes')
        .select('*', { count: 'exact', head: true })
        .eq('likeable_type', 'post')
        .eq('likeable_id', id);

      return { status: 'liked', like_count: count || 0 };
    }
  },
};

// ============================================
// COMMENTS API
// ============================================

export const commentsApi = {
  create: async (data: CreateCommentPayload): Promise<Comment> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!profile) throw new Error('Profile not found');

    const { data: comment, error } = await supabase
      .from('comments')
      .insert({
        post_id: data.post_id,
        author_id: profile.id,
        parent_id: data.parent_id || null,
        content: data.content,
      })
      .select(`
        *,
        author:profiles!comments_author_id_fkey(*)
      `)
      .single();

    if (error) throw error;

    return {
      ...comment,
      like_count: 0,
      is_liked: false,
      children: [],
    } as Comment;
  },

  delete: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('comments')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  like: async (id: string): Promise<LikeResponse> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!profile) throw new Error('Profile not found');

    // Check if already liked
    const { data: existingLike } = await supabase
      .from('likes')
      .select('id')
      .eq('user_id', profile.id)
      .eq('likeable_type', 'comment')
      .eq('likeable_id', id)
      .maybeSingle();

    if (existingLike) {
      // Unlike
      await supabase
        .from('likes')
        .delete()
        .eq('id', existingLike.id);

      const { count } = await supabase
        .from('likes')
        .select('*', { count: 'exact', head: true })
        .eq('likeable_type', 'comment')
        .eq('likeable_id', id);

      return { status: 'unliked', like_count: count || 0 };
    } else {
      // Like
      const { error } = await supabase
        .from('likes')
        .insert({
          user_id: profile.id,
          likeable_type: 'comment',
          likeable_id: id,
        });

      if (error) {
        if (error.code === '23505') {
          throw new Error('Already liked');
        }
        throw error;
      }

      const { count } = await supabase
        .from('likes')
        .select('*', { count: 'exact', head: true })
        .eq('likeable_type', 'comment')
        .eq('likeable_id', id);

      return { status: 'liked', like_count: count || 0 };
    }
  },
};

// ============================================
// LEADERBOARD API
// 24h Karma: Post likes = 5 karma, Comment likes = 1 karma
// ============================================

export const leaderboardApi = {
  getTop: async (): Promise<LeaderboardEntry[]> => {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    // Get all likes from the last 24 hours
    const { data: recentLikes, error: likesError } = await supabase
      .from('likes')
      .select('likeable_type, likeable_id, created_at')
      .gte('created_at', cutoff);

    if (likesError) throw likesError;

    if (!recentLikes || recentLikes.length === 0) {
      return [];
    }

    // Separate post and comment likes
    const postLikeIds = recentLikes
      .filter(l => l.likeable_type === 'post')
      .map(l => l.likeable_id);
    const commentLikeIds = recentLikes
      .filter(l => l.likeable_type === 'comment')
      .map(l => l.likeable_id);

    // Get posts that were liked
    const { data: likedPosts } = await supabase
      .from('posts')
      .select('author_id')
      .in('id', postLikeIds.length > 0 ? postLikeIds : ['00000000-0000-0000-0000-000000000000']);

    // Get comments that were liked
    const { data: likedComments } = await supabase
      .from('comments')
      .select('author_id')
      .in('id', commentLikeIds.length > 0 ? commentLikeIds : ['00000000-0000-0000-0000-000000000000']);

    // Calculate karma per user
    const karmaMap = new Map<string, number>();

    (likedPosts || []).forEach(post => {
      const current = karmaMap.get(post.author_id) || 0;
      karmaMap.set(post.author_id, current + 5);
    });

    (likedComments || []).forEach(comment => {
      const current = karmaMap.get(comment.author_id) || 0;
      karmaMap.set(comment.author_id, current + 1);
    });

    // Sort by karma and get top 5
    const sortedUsers = Array.from(karmaMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    if (sortedUsers.length === 0) {
      return [];
    }

    // Fetch user profiles
    const userIds = sortedUsers.map(([id]) => id);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('*')
      .in('id', userIds);

    const profileMap = new Map((profiles || []).map(p => [p.id, p]));

    return sortedUsers.map(([userId, karma], index) => ({
      rank: index + 1,
      user: profileMap.get(userId) as User,
      karma_24h: karma,
    })).filter(entry => entry.user);
  },
};
