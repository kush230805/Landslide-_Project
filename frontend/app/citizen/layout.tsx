import type { ReactNode } from 'react';
import { DM_Sans, JetBrains_Mono, Outfit } from 'next/font/google';

import { PortalProvider } from '@/components/citizen/PortalProvider';
import PortalShell from '@/components/citizen/PortalShell';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-outfit',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export default function CitizenLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className={`citizen-theme ${outfit.variable} ${dmSans.variable} ${jetbrainsMono.variable} min-h-screen bg-light-background text-light-on-background font-body`}>
      <PortalProvider>
        <PortalShell>{children}</PortalShell>
      </PortalProvider>
    </div>
  );
}
