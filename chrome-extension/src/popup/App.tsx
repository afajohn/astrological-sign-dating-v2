import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from '@/lib/auth/AuthContext';
import { BottomNavigation } from '@/components/BottomNavigation';
import { SignInScreen } from '@/screens/SignInScreen';
import { ExploreScreen } from '@/screens/ExploreScreen';
import { HotlistScreen } from '@/screens/HotlistScreen';
import { MessagesScreen } from '@/screens/MessagesScreen';
import { QuotesScreen } from '@/screens/QuotesScreen';
import { ProfileScreen } from '@/screens/ProfileScreen';
import { RegistrationScreen } from '@/screens/RegistrationScreen';
import type { TabType } from '@/types/navigation';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const AuthenticatedApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('explore');
  const { session } = useAuth();

  if (!session) {
    return <SignInScreen />;
  }

  const renderScreen = () => {
    switch (activeTab) {
      case 'explore':
        return <ExploreScreen />;
      case 'hotlist':
        return <HotlistScreen />;
      case 'messages':
        return <MessagesScreen />;
      case 'quotes':
        return <QuotesScreen />;
      case 'profile':
        return <ProfileScreen />;
      default:
        return <ExploreScreen />;
    }
  };

  return (
    <div className="flex flex-col h-screen max-h-[800px] overflow-hidden">
      <div className="flex-1 overflow-y-auto pb-16">
        {renderScreen()}
      </div>
      <BottomNavigation activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
};

const AppContent: React.FC = () => {
  const { session, isLoading } = useAuth();
  const [showRegistration, setShowRegistration] = useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (showRegistration) {
    return <RegistrationScreen onBack={() => setShowRegistration(false)} />;
  }

  if (!session) {
    return <SignInScreen onNavigateToRegistration={() => setShowRegistration(true)} />;
  }

  return <AuthenticatedApp />;
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </QueryClientProvider>
  );
};

