'use client';

import { Toaster } from 'sonner';
import type { ReactNode } from 'react';

import { AuthProvider } from './AuthProvider';
import { QueryProvider } from './QueryProvider';
import { ThemeProvider } from './ThemeProvider';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <QueryProvider>
        <AuthProvider>
          {children}
          <Toaster
            position="bottom-center"
            richColors
            closeButton
            toastOptions={{
              style: {
                background: 'rgb(var(--md-sys-color-surface-container-high))',
                color: 'rgb(var(--md-sys-color-on-surface))',
                border: '1px solid rgb(var(--md-sys-color-outline-variant))',
              },
            }}
          />
        </AuthProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
