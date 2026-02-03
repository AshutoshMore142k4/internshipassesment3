import { useState, useEffect } from 'react';
import { Trophy, TrendingUp, RefreshCw } from 'lucide-react';
import { LeaderboardEntry } from '@/types';
import { leaderboardApi } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// Mock data for demo
const MOCK_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, user: { id: '1', user_id: 'u1', username: 'alice_dev', avatar_url: null, created_at: '2024-01-01' }, karma_24h: 156 },
  { rank: 2, user: { id: '2', user_id: 'u2', username: 'bob_coder', avatar_url: null, created_at: '2024-01-02' }, karma_24h: 142 },
  { rank: 3, user: { id: '3', user_id: 'u3', username: 'charlie_ui', avatar_url: null, created_at: '2024-01-03' }, karma_24h: 128 },
  { rank: 4, user: { id: '4', user_id: 'u4', username: 'diana_rust', avatar_url: null, created_at: '2024-01-04' }, karma_24h: 95 },
  { rank: 5, user: { id: '5', user_id: 'u5', username: 'evan_py', avatar_url: null, created_at: '2024-01-05' }, karma_24h: 87 },
];

interface LeaderboardProps {
  refreshInterval?: number;
  useMockData?: boolean;
}

export function Leaderboard({ refreshInterval = 30000, useMockData = false }: LeaderboardProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const fetchLeaderboard = async (showRefresh = false) => {
    if (showRefresh) setIsRefreshing(true);
    
    try {
      if (useMockData) {
        await new Promise(resolve => setTimeout(resolve, 500));
        setEntries(MOCK_LEADERBOARD);
      } else {
        const data = await leaderboardApi.getTop();
        setEntries(data);
      }
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
    
    const interval = setInterval(() => {
      fetchLeaderboard();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [refreshInterval, useMockData]);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <span className="text-lg">🏆</span>;
      case 2:
        return <span className="text-lg">🥈</span>;
      case 3:
        return <span className="text-lg">🥉</span>;
      default:
        return <span className="font-bold text-karma">{rank}</span>;
    }
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1:
        return 'text-karma-gold';
      case 2:
        return 'text-karma-silver';
      case 3:
        return 'text-karma-bronze';
      default:
        return 'text-karma';
    }
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp size={20} className="text-primary" />
            Top Contributors
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => fetchLeaderboard(true)}
            disabled={isRefreshing}
            className="h-8 w-8 p-0"
          >
            <RefreshCw size={14} className={cn(isRefreshing && 'animate-spin')} />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Karma earned in the last 24 hours
        </p>
      </CardHeader>

      <CardContent className="pt-0">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-24 mb-1" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <Trophy size={32} className="mx-auto mb-2 opacity-50" />
            <p className="text-sm">No activity in the last 24 hours</p>
          </div>
        ) : (
          <div className="space-y-1">
            {entries.map((entry, index) => (
              <div
                key={entry.user.id}
                className={cn(
                  'flex items-center gap-3 p-2 rounded-lg transition-colors animate-slide-in',
                  index < 3 && 'bg-muted/50'
                )}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="w-7 flex justify-center">
                  {getRankIcon(entry.rank)}
                </div>
                
                <Avatar className="h-8 w-8">
                  <AvatarImage src={entry.user.avatar_url || undefined} alt={entry.user.username} />
                  <AvatarFallback className="bg-secondary text-secondary-foreground text-xs">
                    {entry.user.username.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">
                    {entry.user.username}
                  </p>
                </div>

                <div className={cn('font-bold text-sm', getRankColor(entry.rank))}>
                  {entry.karma_24h}
                  <span className="text-xs font-normal text-muted-foreground ml-1">
                    karma
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground text-center mt-4">
          Updated {lastUpdated.toLocaleTimeString()}
        </p>
      </CardContent>
    </Card>
  );
}
