'use client';

import { AppProvider } from './AppProvider';
import AppShell from './AppShell';

export default function SundayEditApp() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
