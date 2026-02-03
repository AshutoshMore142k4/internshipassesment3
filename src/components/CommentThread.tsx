import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { MessageCircle, MoreHorizontal, Send } from 'lucide-react';
import { Comment } from '@/types';
import { LikeButton } from './LikeButton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';

interface CommentThreadProps {
  comments: Comment[];
  postId: string;
  depth?: number;
  maxDepth?: number;
  onReply?: (parentId: string, content: string) => Promise<void>;
}

export function CommentThread({
  comments,
  postId,
  depth = 0,
  maxDepth = 10,
  onReply,
}: CommentThreadProps) {
  if (!comments || comments.length === 0 || depth > maxDepth) {
    return null;
  }

  return (
    <div className={cn(depth > 0 && 'ml-4 pl-4 border-l-2 border-border/50')}>
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          postId={postId}
          depth={depth}
          maxDepth={maxDepth}
          onReply={onReply}
        />
      ))}
    </div>
  );
}

interface CommentItemProps {
  comment: Comment;
  postId: string;
  depth: number;
  maxDepth: number;
  onReply?: (parentId: string, content: string) => Promise<void>;
}

function CommentItem({ comment, postId, depth, maxDepth, onReply }: CommentItemProps) {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showReplies, setShowReplies] = useState(true);
  const { user } = useAuth();

  const handleSubmitReply = async () => {
    if (!replyContent.trim() || !onReply) return;

    setIsSubmitting(true);
    try {
      await onReply(comment.id, replyContent);
      setReplyContent('');
      setShowReplyForm(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasChildren = comment.children && comment.children.length > 0;
  const canReply = depth < maxDepth && !!user;

  return (
    <div className="py-3 animate-fade-in">
      <div className="flex gap-3">
        <Avatar className="h-8 w-8 flex-shrink-0">
          <AvatarImage src={comment.author?.avatar_url || undefined} alt={comment.author?.username} />
          <AvatarFallback className="bg-secondary text-secondary-foreground text-xs">
            {comment.author?.username?.slice(0, 2).toUpperCase() || 'UN'}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-sm">{comment.author?.username || 'Unknown'}</span>
            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
            </span>
          </div>

          <p className="text-sm mt-1 text-foreground/90 whitespace-pre-wrap break-words">
            {comment.content}
          </p>

          <div className="flex items-center gap-2 mt-2">
            <LikeButton
              type="comment"
              id={comment.id}
              initialLikeCount={comment.like_count}
              initialIsLiked={comment.is_liked}
              size="sm"
            />

            {canReply && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
                onClick={() => setShowReplyForm(!showReplyForm)}
              >
                <MessageCircle size={14} />
                Reply
              </Button>
            )}

            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
            >
              <MoreHorizontal size={14} />
            </Button>
          </div>

          {/* Reply Form */}
          {showReplyForm && (
            <div className="mt-3 flex gap-2 animate-fade-in">
              <Textarea
                placeholder="Write a reply..."
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                className="min-h-[60px] text-sm resize-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    handleSubmitReply();
                  }
                }}
              />
              <Button
                size="sm"
                onClick={handleSubmitReply}
                disabled={!replyContent.trim() || isSubmitting}
                className="self-end"
              >
                <Send size={14} />
              </Button>
            </div>
          )}

          {/* Nested replies */}
          {hasChildren && (
            <div className="mt-2">
              {comment.children!.length > 2 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-muted-foreground mb-2"
                  onClick={() => setShowReplies(!showReplies)}
                >
                  {showReplies
                    ? `Hide ${comment.children!.length} replies`
                    : `Show ${comment.children!.length} replies`}
                </Button>
              )}
              
              {showReplies && (
                <CommentThread
                  comments={comment.children!}
                  postId={postId}
                  depth={depth + 1}
                  maxDepth={maxDepth}
                  onReply={onReply}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
