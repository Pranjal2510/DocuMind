import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { FileText, Database, History, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

const navItems = [
  { path: '/upload', label: 'Upload', icon: FileText },
  { path: '/records', label: 'Records', icon: History },
];

export function Navbar() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <nav className={cn(
      'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
      isHome ? 'bg-transparent' : 'bg-background/80 backdrop-blur-md border-b border-border'
    )}>
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-9 h-9 rounded-xl gradient-bg flex items-center justify-center group-hover:scale-110 transition-transform">
            <Database className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-bold text-xl text-foreground">
            Docu<span className="gradient-text">Mind</span>
          </span>
        </Link>

        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link key={item.path} to={item.path}>
                  <Button
                    variant="ghost"
                    className={cn(
                      'gap-2',
                      isActive && 'bg-accent text-accent-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Button>
                </Link>
              );
            })}
          </div>

          <Link to="/upload">
            <Button className="gradient-bg gap-2 hidden sm:flex">
              <Sparkles className="h-4 w-4" />
              Start Extracting
            </Button>
          </Link>
        </div>
      </div>
    </nav>
  );
}
