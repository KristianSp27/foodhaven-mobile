import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { AuthStack } from './AuthStack';
import { MainStack } from './MainStack';
import { Loading } from '../components/States';

/**
 * Protected routes: the navigator tree is chosen from the auth state.
 * - no user  -> only AuthStack exists, internal screens cannot be reached at all
 * - user     -> MainStack (tabs + detail screens)
 * While Firebase restores the saved session we show a loader (auto-login).
 */
export function RootNavigator() {
  const { user, initializing } = useAuth();

  if (initializing) return <Loading label="Starting Foodhaven..." />;

  return <NavigationContainer>{user ? <MainStack /> : <AuthStack />}</NavigationContainer>;
}
