import { Link } from 'react-router-dom';
import { Feed } from '@/components/Feed';
import { Leaderboard } from '@/components/Leaderboard';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Flame, LogIn, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const Index = () => {
  const { user, profile, signOut, loading } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center">
          <div className="flex items-center gap-2">
            <Flame className="h-6 w-6 text-primary" />
            <span className="font-bold text-lg">Community Feed</span>
          </div>
          <div className="flex-1" />
          <nav className="flex items-center gap-4 text-sm font-medium">
            {loading ? null : user ? (
              <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={profile?.avatar_url || undefined} alt={profile?.username} />
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">
                    {profile?.username?.slice(0, 2).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm font-medium hidden sm:inline">{profile?.username}</span>
                <Button variant="ghost" size="sm" onClick={signOut} className="gap-2">
                  <LogOut size={16} />
                  <span className="hidden sm:inline">Sign Out</span>
                </Button>
              </div>
            ) : (
              <Link to="/auth">
                <Button variant="default" size="sm" className="gap-2">
                  <LogIn size={16} />
                  Sign In
                </Button>
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* Feed Column */}
          <div className="min-w-0">
            <Feed />
          </div>

          {/* Sidebar */}
          <aside className="hidden lg:block space-y-6">
            <div className="sticky top-20">
              <Leaderboard />
              
              <Separator className="my-6" />
              
              {/* Karma Rules Card */}
              <div className="rounded-lg border bg-card p-4">
                <h3 className="font-semibold mb-3 text-sm">Karma System</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-center justify-between">
                    <span>Post like received</span>
                    <span className="font-medium text-primary">+5 karma</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>Comment like received</span>
                    <span className="font-medium text-primary">+1 karma</span>
                  </li>
                </ul>
                <p className="text-xs text-muted-foreground mt-3">
                  Leaderboard shows karma earned in the last 24 hours only.
                </p>
              </div>

              {!user && (
                <div className="mt-4 rounded-lg border border-primary/50 bg-primary/5 p-4">
                  <h4 className="font-semibold text-sm mb-2">
                    Join the Community
                  </h4>
                  <p className="text-xs text-muted-foreground mb-3">
                    Sign in to create posts, comment, and earn karma!
                  </p>
                  <Link to="/auth">
                    <Button size="sm" className="w-full">Sign In</Button>
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default Index;
