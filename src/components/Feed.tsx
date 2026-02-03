import { useState, useEffect } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { Post } from '@/types';
import { postsApi } from '@/services/api';
import { PostCard } from './PostCard';
import { CreatePost } from './CreatePost';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

// Mock data for demo
const MOCK_POSTS: Post[] = [
  {
    id: '1',
    author_id: '1',
    author: { id: '1', user_id: 'u1', username: 'alice_dev', avatar_url: null, created_at: '2024-01-01' },
    content: 'Just shipped a new feature using React! The threaded comments are working beautifully. 🚀\n\nWhat do you think about nested comment structures?',
    like_count: 24,
    comment_count: 5,
    is_liked: false,
    created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    comments: [
      {
        id: '1',
        post_id: '1',
        author_id: '2',
        parent_id: null,
        author: { id: '2', user_id: 'u2', username: 'bob_coder', avatar_url: null, created_at: '2024-01-02' },
        content: 'Looks great! How did you handle the N+1 query problem?',
        children: [
          {
            id: '2',
            post_id: '1',
            author_id: '1',
            parent_id: '1',
            author: { id: '1', user_id: 'u1', username: 'alice_dev', avatar_url: null, created_at: '2024-01-01' },
            content: 'Used efficient prefetching - works like a charm!',
            children: [],
            like_count: 5,
            is_liked: false,
            created_at: new Date(Date.now() - 1.5 * 60 * 60 * 1000).toISOString(),
          },
        ],
        like_count: 8,
        is_liked: false,
        created_at: new Date(Date.now() - 1.8 * 60 * 60 * 1000).toISOString(),
      },
    ],
  },
  {
    id: '2',
    author_id: '3',
    author: { id: '3', user_id: 'u3', username: 'charlie_ui', avatar_url: null, created_at: '2024-01-03' },
    content: 'Hot take: Tailwind CSS + shadcn/ui is the best combo for rapid prototyping. Fight me. 😄',
    like_count: 42,
    comment_count: 12,
    is_liked: true,
    created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    comments: [],
  },
];

interface FeedProps {
  useMockData?: boolean;
}

export function Feed({ useMockData = false }: FeedProps) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const fetchPosts = async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    
    try {
      if (useMockData) {
        await new Promise(resolve => setTimeout(resolve, 500));
        setPosts(MOCK_POSTS);
      } else {
        const data = await postsApi.getAll(user?.id);
        setPosts(data);
      }
    } catch (error) {
      console.error('Failed to load posts:', error);
      toast({
        title: 'Error',
        description: 'Failed to load posts',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [useMockData, user?.id]);

  const handleRefresh = () => {
    fetchPosts(true);
  };

  const handlePostCreated = (newPost: Post) => {
    setPosts(prev => [newPost, ...prev]);
  };

  const handlePostUpdate = (updatedPost: Post) => {
    setPosts(prev =>
      prev.map(p => (p.id === updatedPost.id ? updatedPost : p))
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Feed</h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleRefresh}
          disabled={isRefreshing}
        >
          <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
        </Button>
      </div>

      {user && <CreatePost onPostCreated={handlePostCreated} />}

      <div className="space-y-4">
        {posts.map(post => (
          <PostCard key={post.id} post={post} onUpdate={handlePostUpdate} />
        ))}
      </div>

      {posts.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p>No posts yet. Be the first to share something!</p>
        </div>
      )}
    </div>
  );
}
