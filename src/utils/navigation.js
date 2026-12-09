import { router } from 'expo-router';

export const goBackOrReplace = (fallbackRoute) => {
  router.replace(fallbackRoute);
};
