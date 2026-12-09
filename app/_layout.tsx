// app/_layout.js
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useState } from 'react';
import LoadingScreen from '../src/components/LoadingScreen';
import { AuthProvider, useAuth } from '../src/contexts/AuthContext';
import SplashScreen from './components/SplashScreen';

function LayoutContent() {
  const { loading } = useAuth();
  const [showSplash, setShowSplash] = useState(true);

  // Stable reference, so the splash animation never restarts on re-render.
  const handleSplashEnd = useCallback(() => setShowSplash(false), []);

  if (showSplash) {
    return (
      <>
        <StatusBar style="light" />
        <SplashScreen onAnimationEnd={handleSplashEnd} />
      </>
    );
  }

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F1F5F9' } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(main)" />
      </Stack>
    </>
  );
}

export default function Layout() {
  return (
    <AuthProvider>
      <LayoutContent />
    </AuthProvider>
  );
}