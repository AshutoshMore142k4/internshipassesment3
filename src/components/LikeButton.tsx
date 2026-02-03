import { useState } from 'react';
import { Heart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { postsApi, commentsApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface LikeButtonProps {
  type: 'post' | 'comment';
  id: string;
  initialLikeCount: number;
  initialIsLiked: boolean;
  size?: 'sm' | 'md' | 'lg';
  onLikeChange?: (likeCount: number, isLiked: boolean) => void;
}

export function LikeButton({
  type,
  id,
  initialLikeCount,
  initialIsLiked,
  size = 'md',
  onLikeChange,
}: LikeButtonProps) {
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [isLiked, setIsLiked] = useState(initialIsLiked);
  const [isLoading, setIsLoading] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const handleLike = async () => {
    if (isLoading) return;

    if (!user) {
      toast({
        title: 'Sign in required',
        description: 'Please sign in to like posts',
        variant: 'destructive',
      });
      return;
    }

    // Optimistic update
    const previousLikeCount = likeCount;
    const previousIsLiked = isLiked;
    const newIsLiked = !isLiked;
    const newLikeCount = newIsLiked ? likeCount + 1 : likeCount - 1;

    setIsLiked(newIsLiked);
    setLikeCount(newLikeCount);
    setIsLoading(true);
    
    if (newIsLiked) {
      setIsAnimating(true);
      setTimeout(() => setIsAnimating(false), 300);
    }

    try {
      const api = type === 'post' ? postsApi : commentsApi;
      const response = await api.like(id);
      
      // Sync with server response
      setLikeCount(response.like_count);
      setIsLiked(response.status === 'liked');
      onLikeChange?.(response.like_count, response.status === 'liked');
    } catch (error) {
      // Rollback on error
      setIsLiked(previousIsLiked);
      setLikeCount(previousLikeCount);

      const message = error instanceof Error ? error.message : 'Failed to like';
      
      if (message.includes('Already liked') || message.includes('400')) {
        toast({
          title: 'Already liked',
          description: "You've already liked this content",
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Error',
          description: message,
          variant: 'destructive',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const sizeClasses = {
    sm: 'h-7 text-xs gap-1',
    md: 'h-9 text-sm gap-1.5',
    lg: 'h-11 text-base gap-2',
  };

  const iconSizes = {
    sm: 14,
    md: 16,
    lg: 20,
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleLike}
      disabled={isLoading}
      className={cn(
        sizeClasses[size],
        'px-2 transition-all duration-200',
        isLiked 
          ? 'text-accent hover:text-accent/80' 
          : 'text-muted-foreground hover:text-foreground',
        isAnimating && 'animate-pulse-like'
      )}
    >
      <Heart
        size={iconSizes[size]}
        className={cn(
          'transition-all duration-200',
          isLiked && 'fill-current'
        )}
      />
      <span className="font-medium tabular-nums">{likeCount}</span>
    </Button>
  );
}
