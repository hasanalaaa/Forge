'use client';

import { useThemeStore } from '@/stores/themeStore';

export function useTheme() {
  const { theme, resolvedTheme, setTheme } = useThemeStore();
  return { theme, resolvedTheme, setTheme };
}
