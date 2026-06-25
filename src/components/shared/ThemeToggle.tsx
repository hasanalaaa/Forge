'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const toggle = () => setTheme(isDark ? 'light' : 'dark');

  return (
    <button
      onClick={toggle}
      className={cn(
        'relative flex h-8 w-16 items-center rounded-full p-1 transition-colors duration-300',
        'bg-[var(--bg-overlay)] border border-[var(--border-default)]',
        'hover:border-[var(--border-strong)] focus-ring'
      )}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      <motion.div
        className={cn(
          'flex h-6 w-6 items-center justify-center rounded-full',
          'bg-[var(--accent-primary)] text-white shadow-sm'
        )}
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        style={{ x: isDark ? 0 : 32 }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={isDark ? 'moon' : 'sun'}
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 90 }}
            transition={{ duration: 0.2 }}
          >
            {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </button>
  );
}
