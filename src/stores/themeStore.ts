import { create } from 'zustand';

type Theme = 'dark' | 'light' | 'system';

interface ThemeState {
  theme: Theme;
  resolvedTheme: 'dark' | 'light';
  setTheme: (theme: Theme) => void;
}

function getSystemTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme: Theme): 'dark' | 'light' {
  const resolved = theme === 'system' ? getSystemTheme() : theme;
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', resolved);
    // Set cookie for SSR hydration
    document.cookie = `forge-theme=${theme};path=/;max-age=${60 * 60 * 24 * 365};SameSite=Lax`;
    // Persist to localStorage
    localStorage.setItem('forge-theme', theme);
  }
  return resolved;
}

export const useThemeStore = create<ThemeState>((set) => {
  // Read initial theme from localStorage
  let initialTheme: Theme = 'dark';
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('forge-theme') as Theme | null;
    if (stored && ['dark', 'light', 'system'].includes(stored)) {
      initialTheme = stored;
    }
  }
  const resolvedTheme = applyTheme(initialTheme);

  return {
    theme: initialTheme,
    resolvedTheme,
    setTheme: (theme: Theme) => {
      const resolved = applyTheme(theme);
      set({ theme, resolvedTheme: resolved });
    },
  };
});
