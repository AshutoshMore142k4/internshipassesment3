import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { MessageCircle, Share2, Bookmark, MoreHorizontal, Send } from 'lucide-react';
import { Post, Comment } from '@/types';
import { LikeButton } from './LikeButton';
import { CommentThread } from './CommentThread';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { commentsApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface PostCardProps {
  post: Post;
  onUpdate?: (updatedPost: Post) => void;
}

export function PostCard({ post, onUpdate }: PostCardProps) {
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>(post.comments || []);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const handleAddComment = async () => {
    if (!newComment.trim()) return;

    if (!user) {
      toast({
        title: 'Sign in required',
        description: 'Please sign in to comment',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const comment = await commentsApi.create({
        post_id: post.id,
        content: newComment,
      });
      
      setComments((prev) => [comment, ...prev]);
      setNewComment('');
      
      if (onUpdate) {
        onUpdate({ ...post, comment_count: post.comment_count + 1 });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add comment',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReply = async (parentId: string, content: string) => {
    try {
      const reply = await commentsApi.create({
        post_id: post.id,
        content,
        parent_id: parentId,
      });

      // Update the comment tree
      const addReplyToTree = (comments: Comment[]): Comment[] => {
        return comments.map((comment) => {
          if (comment.id === parentId) {
            return {
              ...comment,
              children: [reply, ...(comment.children || [])],
            };
          }
          if (comment.children) {
            return {
              ...comment,
              children: addReplyToTree(comment.children),
            };
          }
          return comment;
        });
      };

      setComments(addReplyToTree(comments));
      
      if (onUpdate) {
        onUpdate({ ...post, comment_count: post.comment_count + 1 });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add reply',
        variant: 'destructive',
      });
      throw error;
    }
  };

  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md animate-fade-in">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={post.author?.avatar_url || undefined} alt={post.author?.username} />
              <AvatarFallback className="bg-primary/10 text-primary font-medium">
                {post.author?.username?.slice(0, 2).toUpperCase() || 'UN'}
              </AvatarFallback>
            </Avatar>
            <div>
              <h4 className="font-semibold text-sm">{post.author?.username || 'Unknown'}</h4>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
              </p>
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreHorizontal size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Report</DropdownMenuItem>
              <DropdownMenuItem>Copy link</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="pb-3">
        <p className="text-foreground/90 whitespace-pre-wrap break-words leading-relaxed">
          {post.content}
        </p>
      </CardContent>

      <CardFooter className="flex-col items-stretch pt-0">
        <div className="flex items-center justify-between py-2">
          <div className="flex items-center gap-1">
            <LikeButton
              type="post"
              id={post.id}
              initialLikeCount={post.like_count}
              initialIsLiked={post.is_liked}
            />

            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-muted-foreground hover:text-foreground"
              onClick={() => setShowComments(!showComments)}
            >
              <MessageCircle size={16} />
              <span className="tabular-nums">{post.comment_count}</span>
            </Button>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-9 w-9 p-0 text-muted-foreground hover:text-foreground"
            >
              <Share2 size={16} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-9 w-9 p-0 text-muted-foreground hover:text-foreground"
            >
              <Bookmark size={16} />
            </Button>
          </div>
        </div>

        {/* Comments Section */}
        {showComments && (
          <>
            <Separator className="my-3" />
            
            {/* New Comment Input */}
            {user && (
              <div className="flex gap-2 mb-4">
                <Textarea
                  placeholder="Write a comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="min-h-[60px] text-sm resize-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                      handleAddComment();
                    }
                  }}
                />
                <Button
                  size="sm"
                  onClick={handleAddComment}
                  disabled={!newComment.trim() || isSubmitting}
                  className="self-end"
                >
                  <Send size={14} />
                </Button>
              </div>
            )}

            {/* Comment Thread */}
            {comments.length > 0 ? (
              <CommentThread
                comments={comments}
                postId={post.id}
                onReply={handleReply}
              />
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No comments yet. Be the first to comment!
              </p>
            )}
          </>
        )}
      </CardFooter>
    </Card>
  );
}
