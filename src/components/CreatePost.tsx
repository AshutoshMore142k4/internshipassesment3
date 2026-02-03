import { useState } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { postsApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { Post } from '@/types';
import { useAuth } from '@/hooks/useAuth';

interface CreatePostProps {
  onPostCreated?: (post: Post) => void;
}

export function CreatePost({ onPostCreated }: CreatePostProps) {
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { profile } = useAuth();

  const handleSubmit = async () => {
    if (!content.trim()) return;

    setIsSubmitting(true);
    try {
      const post = await postsApi.create({ content });
      setContent('');
      onPostCreated?.(post);
      toast({
        title: 'Post created!',
        description: 'Your post has been published.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create post. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const charCount = content.length;
  const maxChars = 500;
  const isOverLimit = charCount > maxChars;

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex gap-3">
          <Avatar className="h-10 w-10 flex-shrink-0">
            <AvatarImage src={profile?.avatar_url || undefined} alt={profile?.username} />
            <AvatarFallback className="bg-primary text-primary-foreground">
              {profile?.username?.slice(0, 2).toUpperCase() || 'ME'}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 space-y-3">
            <Textarea
              placeholder="What's on your mind?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[100px] resize-none border-0 bg-muted/50 focus-visible:ring-1"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  handleSubmit();
                }
              }}
            />

            <div className="flex items-center justify-between">
              <span
                className={`text-xs ${
                  isOverLimit
                    ? 'text-destructive'
                    : charCount > maxChars * 0.9
                    ? 'text-warning'
                    : 'text-muted-foreground'
                }`}
              >
                {charCount}/{maxChars}
              </span>

              <Button
                onClick={handleSubmit}
                disabled={!content.trim() || isOverLimit || isSubmitting}
                size="sm"
                className="gap-2"
              >
                <Send size={14} />
                Post
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
