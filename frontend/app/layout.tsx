import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Trinetra — Landslide Risk Monitoring System',
  description:
    'Continuous AI-assisted landslide risk monitoring and public safety advisories for the North Eastern Region of India.',
  openGraph: {
    title: 'Trinetra — Landslide Risk Monitoring System',
    description:
      'Continuous AI-assisted landslide risk monitoring and public safety advisories for the North Eastern Region of India.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Trinetra — Landslide Risk Monitoring System',
    description:
      'Continuous AI-assisted landslide risk monitoring and public safety advisories for the North Eastern Region of India.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-civ-ground text-civ-ink font-body antialiased selection:bg-civ-cobalt-tint selection:text-civ-cobalt" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
