import React from 'react';
import { Compass, Heart, MessageSquare, BookOpen, User } from 'lucide-react';
import { cn } from '@/lib/utils';

type TabType = 'explore' | 'hotlist' | 'messages' | 'quotes' | 'profile';

type BottomNavigationProps = {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
};

const tabs: { key: TabType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'explore', label: 'Explore', icon: Compass },
  { key: 'hotlist', label: 'Hotlist', icon: Heart },
  { key: 'messages', label: 'Messages', icon: MessageSquare },
  { key: 'quotes', label: 'Quotes', icon: BookOpen },
  { key: 'profile', label: 'Profile', icon: User },
];

export const BottomNavigation: React.FC<BottomNavigationProps> = ({ activeTab, onTabChange }) => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-50">
      <div className="flex items-center justify-around px-2 py-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          
          return (
            <button
              key={tab.key}
              onClick={() => onTabChange(tab.key)}
              className={cn(
                'flex flex-col items-center justify-center px-3 py-2 rounded-lg transition-colors',
                'hover:bg-accent hover:text-accent-foreground',
                'min-w-[60px] flex-1',
                isActive ? 'text-primary' : 'text-muted-foreground'
              )}
              aria-label={tab.label}
              aria-selected={isActive}
            >
              <Icon className={cn('h-5 w-5 mb-1', isActive && 'text-primary')} />
              <span className={cn('text-xs font-medium', isActive && 'text-primary font-semibold')}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

