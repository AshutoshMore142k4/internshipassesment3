import { useState, useEffect } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { Post } from '@/types';
import { postsApi } from '@/services/api';
import { PostCard } from './PostCard';
import { CreatePost } from './CreatePost';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

// Mock data for demo (remove when Django API is connected)
const MOCK_POSTS: Post[] = [
  {
    id: 1,
    author: { id: 1, username: 'alice_dev', created_at: '2024-01-01' },
    content: 'Just shipped a new feature using React and Django! The threaded comments are working beautifully. 🚀\n\nWhat do you think about nested comment structures?',
    like_count: 24,
    comment_count: 5,
    is_liked: false,
    created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    comments: [
      {
        id: 1,
        post: 1,
        author: { id: 2, username: 'bob_coder', created_at: '2024-01-02' },
        content: 'Looks great! How did you handle the N+1 query problem?',
        parent: null,
        children: [
          {
            id: 2,
            post: 1,
            author: { id: 1, username: 'alice_dev', created_at: '2024-01-01' },
            content: 'Used django-mptt with prefetch_related - works like a charm!',
            parent: 1,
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
    id: 2,
    author: { id: 3, username: 'charlie_ui', created_at: '2024-01-03' },
    content: 'Hot take: Tailwind CSS + shadcn/ui is the best combo for rapid prototyping. Fight me. 😄',
    like_count: 42,
    comment_count: 12,
    is_liked: true,
    created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    comments: [],
  },
  {
    id: 3,
    author: { id: 4, username: 'diana_rust', created_at: '2024-01-04' },
    content: 'Finally implemented atomic transactions for the like button. No more race conditions!\n\n```python\nwith transaction.atomic():\n    like, created = Like.objects.select_for_update().get_or_create(...)\n```\n\nConcurrency is hard, but so satisfying when you get it right.',
    like_count: 67,
    comment_count: 8,
    is_liked: false,
    created_at: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    comments: [],
  },
];

interface FeedProps {
  useMockData?: boolean;
}

export function Feed({ useMockData = true }: FeedProps) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const { toast } = useToast();

  const fetchPosts = async (pageNum = 1, refresh = false) => {
    if (refresh) setIsRefreshing(true);
    
    try {
      if (useMockData) {
        await new Promise(resolve => setTimeout(resolve, 500));
        if (pageNum === 1) {
          setPosts(MOCK_POSTS);
        }
        setHasMore(false);
      } else {
        const response = await postsApi.getAll(pageNum);
        if (pageNum === 1) {
          setPosts(response.results);
        } else {
          setPosts(prev => [...prev, ...response.results]);
        }
        setHasMore(response.next !== null);
      }
    } catch (error) {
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
  }, [useMockData]);

  const handleRefresh = () => {
    setPage(1);
    fetchPosts(1, true);
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchPosts(nextPage);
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

      <CreatePost onPostCreated={handlePostCreated} />

      <div className="space-y-4">
        {posts.map(post => (
          <PostCard key={post.id} post={post} onUpdate={handlePostUpdate} />
        ))}
      </div>

      {hasMore && (
        <div className="flex justify-center pt-4">
          <Button variant="outline" onClick={handleLoadMore}>
            Load more
          </Button>
        </div>
      )}

      {posts.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p>No posts yet. Be the first to share something!</p>
        </div>
      )}
    </div>
  );
}
