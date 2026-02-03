import { Feed } from '@/components/Feed';
import { Leaderboard } from '@/components/Leaderboard';
import { Separator } from '@/components/ui/separator';
import { Flame } from 'lucide-react';

const Index = () => {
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
            <a href="#" className="text-foreground/60 hover:text-foreground transition-colors">
              Explore
            </a>
            <a href="#" className="text-foreground/60 hover:text-foreground transition-colors">
              Notifications
            </a>
            <a href="#" className="text-foreground/60 hover:text-foreground transition-colors">
              Profile
            </a>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* Feed Column */}
          <div className="min-w-0">
            <Feed useMockData={true} />
          </div>

          {/* Sidebar */}
          <aside className="hidden lg:block space-y-6">
            <div className="sticky top-20">
              <Leaderboard useMockData={true} />
              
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

              {/* Django API Notice */}
              <div className="mt-4 rounded-lg border border-warning/50 bg-warning/10 p-4">
                <h4 className="font-semibold text-sm mb-2 text-warning">
                  ⚠️ Demo Mode
                </h4>
                <p className="text-xs text-muted-foreground">
                  Using mock data. Connect to your Django API by setting{' '}
                  <code className="bg-muted px-1 rounded">VITE_API_URL</code>{' '}
                  in <code className="bg-muted px-1 rounded">.env</code>
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default Index;
