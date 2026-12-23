import { router } from 'expo-router';

/** Closes to wherever this was opened from, or Home when it was opened by itself. */
export const closeScreen = () => (router.canGoBack() ? router.back() : router.replace('/'));
