import { create } from 'zustand';

const getInitialDark = () => {
  if (typeof window === 'undefined') return false;
  const stored = localStorage.getItem('datapilot-theme');
  if (stored) return stored === 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

export const useThemeStore = create((set) => ({
  isDark: getInitialDark(),

  toggle: () =>
    set((state) => {
      const next = !state.isDark;
      localStorage.setItem('datapilot-theme', next ? 'dark' : 'light');
      document.documentElement.classList.toggle('dark', next);
      return { isDark: next };
    }),

  init: () => {
    const isDark = getInitialDark();
    document.documentElement.classList.toggle('dark', isDark);
    set({ isDark });
  },
}));
