import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, BackHandler, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthSessionProvider } from './lib/auth/AuthSessionProvider';
import { useSupabaseAuth } from './lib/auth/useSupabaseAuth';
import { hasCompletedOnboarding, markOnboardingComplete, isEmailVerified } from './lib/auth/onboarding';
import { fetchMyProfile } from './lib/profiles/api';
import SignInScreen from './screens/SignInScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import RegistrationOnboardingScreen from './screens/RegistrationOnboardingScreen';
import ExploreScreen from './screens/ExploreScreen';
import HotlistScreen from './screens/HotlistScreen';
import ConversationsListScreen from './screens/ConversationsListScreen';
import { DailyQuotesScreen } from './screens/DailyQuotesScreen';
import { HomeScreen } from './screens/HomeScreen';
import ProfileScreen from './screens/ProfileScreen';
import ProfilePhotoScreen from './screens/ProfilePhotoScreen';
import ConversationScreen from './screens/ConversationScreen';
import { BottomTabNavigator } from './components/BottomTabNavigator';
import { TabType } from './types/navigation';
type SubRoute = 'home' | 'edit' | 'photo';
type ConversationRoute = {
  conversationId?: string;
  targetUserId?: string;
  compatibility?: number;
} | null;

const UnauthenticatedApp: React.FC<{ onNavigateToRegistration: () => void }> = ({ onNavigateToRegistration }) => {
  const [activeTab, setActiveTab] = useState<TabType>('explore');
  const [showSignIn, setShowSignIn] = useState(false);

  const handleTabChange = (tab: TabType) => {
    // For unauthenticated users, only allow explore tab
    // Profile tab shows SignInScreen
    // Other tabs show auth prompts
    if (tab === 'explore') {
      setActiveTab(tab);
      setShowSignIn(false);
    } else if (tab === 'profile') {
      // Profile button shows SignInScreen for unauthenticated users
      setActiveTab(tab);
      setShowSignIn(true);
    } else {
      // For other tabs (hotlist, messages, quotes), show auth prompt or navigate to registration
      onNavigateToRegistration();
    }
  };

  const renderScreen = () => {
    if (activeTab === 'profile' && showSignIn) {
      return (
        <SignInScreen
          onNavigateToRegistration={onNavigateToRegistration}
        />
      );
    }
    
    // Default to explore screen
    return (
      <ExploreScreen
        onNavigateToConversation={undefined}
        requireAuth={true}
        onNavigateToRegistration={onNavigateToRegistration}
      />
    );
  };

  // Hide bottom nav when SignInScreen is shown
  const showBottomNav = !showSignIn;

  return (
    <View style={styles.container}>
      {renderScreen()}
      {showBottomNav && (
        <BottomTabNavigator activeTab={activeTab} onTabChange={handleTabChange} />
      )}
    </View>
  );
};

const AuthenticatedApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('explore');
  const [subRoute, setSubRoute] = useState<SubRoute>('home');
  const [conversationRoute, setConversationRoute] = useState<ConversationRoute>(null);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setSubRoute('home');
  };

  const handleNavigateToEdit = () => {
    setSubRoute('edit');
  };

  const handleNavigateToPhoto = () => {
    setSubRoute('photo');
  };

  const handleBackFromEdit = () => {
    setSubRoute('home');
  };

  const handleBackFromPhoto = () => {
    setSubRoute('home');
  };

  const handleNavigateToConversation = (
    firstParam?: string,
    secondParam?: string | number,
    thirdParam?: number
  ) => {
    // Detect pattern: if secondParam is a number, it's (targetUserId, compatibility)
    // Otherwise, it's (conversationId, targetUserId)
    if (typeof secondParam === 'number') {
      // Pattern: (targetUserId, compatibility)
      setConversationRoute({ 
        conversationId: undefined, 
        targetUserId: firstParam, 
        compatibility: secondParam 
      });
    } else {
      // Pattern: (conversationId, targetUserId, compatibility?)
      setConversationRoute({ 
        conversationId: firstParam, 
        targetUserId: secondParam as string | undefined, 
        compatibility: thirdParam 
      });
    }
  };

  const handleBackFromConversation = () => {
    setConversationRoute(null);
  };

  const renderScreen = () => {
    // Conversation screen takes priority
    if (conversationRoute) {
      return (
        <ConversationScreen
          conversationId={conversationRoute.conversationId}
          targetUserId={conversationRoute.targetUserId}
          compatibility={conversationRoute.compatibility}
          onBack={handleBackFromConversation}
        />
      );
    }

    if (activeTab === 'explore') {
      return <ExploreScreen onNavigateToConversation={handleNavigateToConversation} />;
    }

    if (activeTab === 'hotlist') {
      return <HotlistScreen />;
    }

    if (activeTab === 'messages') {
      return <ConversationsListScreen onNavigateToConversation={handleNavigateToConversation} />;
    }

    if (activeTab === 'quotes') {
      return <DailyQuotesScreen />;
    }

    if (activeTab === 'profile') {
      if (subRoute === 'edit') {
        return (
          <View style={{ flex: 1 }}>
            <ProfileScreen onBack={handleBackFromEdit} />
          </View>
        );
      }
      if (subRoute === 'photo') {
        return (
          <View style={{ flex: 1 }}>
            <ProfilePhotoScreen onBack={handleBackFromPhoto} />
          </View>
        );
      }
      return (
        <HomeScreen
          onNavigateToEdit={handleNavigateToEdit}
          onNavigateToPhoto={handleNavigateToPhoto}
          onNavigateToConversation={handleNavigateToConversation}
          onBack={() => setActiveTab('explore')}
        />
      );
    }

    return null;
  };

  // Hide bottom nav when in a conversation screen
  const showBottomNav = !conversationRoute && (activeTab === 'explore' || activeTab === 'hotlist' || activeTab === 'messages' || activeTab === 'quotes' || (activeTab === 'profile' && subRoute === 'home'));

  // Handle Android back button
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      // If in conversation, go back
      if (conversationRoute) {
        handleBackFromConversation();
        return true; // Prevent default behavior
      }

      // If in sub-route (edit/photo), go back to home
      if (subRoute !== 'home') {
        setSubRoute('home');
        return true; // Prevent default behavior
      }

      // Otherwise, allow default Android behavior (minimize/close app)
      return false;
    });

    return () => backHandler.remove();
  }, [conversationRoute, subRoute]);

  return (
    <View style={styles.container}>
      {renderScreen()}
      {showBottomNav && (
        <BottomTabNavigator activeTab={activeTab} onTabChange={handleTabChange} />
      )}
    </View>
  );
};

const AuthGate: React.FC = () => {
  const { session, isLoading } = useSupabaseAuth();
  const [checkingOnboarding, setCheckingOnboarding] = useState(true);
  const [showRegistrationOnboarding, setShowRegistrationOnboarding] = useState(false);
  const [showIntroOnboarding, setShowIntroOnboarding] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!isLoading && session) {
        const user = session.user;
        const userId = user.id;

        try {
          // Check if profile exists and has required fields
          const profile = await fetchMyProfile(userId);
          const hasCompleteProfile = profile && profile.gender && profile.seeking && profile.country;

          if (!hasCompleteProfile) {
            // Show registration onboarding if profile is incomplete (regardless of email verification)
            if (mounted) {
              setShowRegistrationOnboarding(true);
              setShowIntroOnboarding(false);
              setCheckingOnboarding(false);
            }
            return;
          }

          // Profile is complete, check intro onboarding
          if (isEmailVerified(user)) {
            const completed = await hasCompletedOnboarding(userId);
            if (mounted) {
              setShowRegistrationOnboarding(false);
              setShowIntroOnboarding(!completed);
              setCheckingOnboarding(false);
            }
          } else {
            // Profile complete but email not verified - wait for verification
            if (mounted) {
              setShowRegistrationOnboarding(false);
              setShowIntroOnboarding(false);
              setCheckingOnboarding(false);
            }
          }
        } catch (error) {
          console.error('Error checking onboarding status:', error);
          // If profile fetch fails, assume new user needs registration
          if (mounted) {
            setShowRegistrationOnboarding(true);
            setShowIntroOnboarding(false);
            setCheckingOnboarding(false);
          }
        }
      } else if (!isLoading && !session) {
        // No session, no need to check onboarding
        if (mounted) {
          setCheckingOnboarding(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [session, isLoading]);

  const handleRegistrationOnboardingComplete = async () => {
    setShowRegistrationOnboarding(false);
    // After registration, check if we should show intro onboarding
    if (session?.user && isEmailVerified(session.user)) {
      const userId = session.user.id;
      const completed = await hasCompletedOnboarding(userId);
      setShowIntroOnboarding(!completed);
    }
  };

  const handleRegistrationOnboardingCancel = () => {
    setShowRegistrationOnboarding(false);
  };

  const handleIntroOnboardingComplete = async () => {
    if (session?.user?.id) {
      await markOnboardingComplete(session.user.id);
      setShowIntroOnboarding(false);
    }
  };

  if (isLoading || checkingOnboarding) {
    return (
      <View style={styles.container}>
        <ActivityIndicator />
      </View>
    );
  }

  // Show registration onboarding if user clicked "Create Account" (even without session)
  // This takes priority over showing ExploreScreen when user explicitly requests registration
  if (!session && showRegistrationOnboarding) {
    return (
      <RegistrationOnboardingScreen 
        onComplete={handleRegistrationOnboardingComplete}
        onCancel={handleRegistrationOnboardingCancel}
      />
    );
  }

  // If no session, show ExploreScreen with bottom navigation (limited experience)
  if (!session) {
    return (
      <UnauthenticatedApp
        onNavigateToRegistration={() => setShowRegistrationOnboarding(true)}
      />
    );
  }

  // Show registration onboarding if profile is incomplete (authenticated users without complete profile)
  if (session && showRegistrationOnboarding) {
    return (
      <RegistrationOnboardingScreen 
        onComplete={handleRegistrationOnboardingComplete}
        onCancel={handleRegistrationOnboardingCancel}
      />
    );
  }

  // Show intro onboarding for verified users who haven't seen it yet
  if (session && showIntroOnboarding && isEmailVerified(session.user)) {
    return <OnboardingScreen onComplete={handleIntroOnboardingComplete} />;
  }

  // Show AuthenticatedApp if user is signed in and completed onboarding
  if (session) {
    return <AuthenticatedApp />;
  }

  // Fallback: Show ExploreScreen (should not reach here, but safety fallback)
  return (
    <UnauthenticatedApp
      onNavigateToRegistration={() => setShowRegistrationOnboarding(true)}
    />
  );
};

const queryClient = new QueryClient();

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <AuthSessionProvider>
            <AuthGate />
            <StatusBar style="auto" />
          </AuthSessionProvider>
        </SafeAreaProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
