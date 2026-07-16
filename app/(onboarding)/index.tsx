import { useEffect } from 'react';
import { router } from 'expo-router';
import { useAuthStore } from '../../store/authStore';

export default function OnboardingIndex() {
  const { isAuthenticated, isGuest, role } = useAuthStore();

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isAuthenticated) {
        if (role === 'prestador' || role === 'admin') {
          router.replace('/(prestador)');
        } else {
          router.replace('/(tabs)');
        }
      } else if (isGuest) {
        router.replace('/(tabs)');
      } else {
        router.replace('/(onboarding)/welcome');
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [isAuthenticated, isGuest, role]);

  return null;
}
