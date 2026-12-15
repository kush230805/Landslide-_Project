'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Activity, ArrowRight, Globe, Mountain, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';

export default function Home() {
  return (
    <div className="relative min-h-screen flex flex-col justify-between text-civ-ink overflow-x-hidden">

      {/* Background Topographic Map */}
      <div className="fixed inset-0 z-0 pointer-events-none select-none">
        <Image
          src="/assets/home_image.png"
          alt="3D topographic elevation map of the North Eastern Region of India"
          fill
          priority
          sizes="100vw"
          referrerPolicy="no-referrer"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-civ-ground/40" />
      </div>

      {/* Header */}
      <header className="relative z-10 bg-civ-surface/80 backdrop-blur-md border-b border-civ-border/80">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">

          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-civ-cobalt-tint text-civ-cobalt flex items-center justify-center shrink-0">
              <Mountain className="w-5 h-5" aria-hidden="true" />
            </span>

            <div>
              <div className="text-base font-bold text-civ-ink leading-tight">
                Trinetra
              </div>
              <div className="font-mono text-[11px] tracking-wider text-civ-muted uppercase">
                North Eastern Region · AI Early Warning
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-civ-online-tint text-civ-online font-mono text-xs font-medium whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-civ-online" />
              SYSTEM ONLINE
            </span>

            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-civ-cobalt-tint text-civ-cobalt font-mono text-xs font-medium whitespace-nowrap">
              <Activity className="w-3.5 h-3.5" />
              MONITORING ACTIVE
            </span>
          </div>
        </div>
      </header>

      {/* Main Gateway */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 md:px-8 py-12">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-5xl flex flex-col gap-8"
        >

          {/* Hero Section */}
          <div className="text-center max-w-2xl mx-auto flex flex-col gap-2 bg-civ-surface/95 border border-civ-border rounded-[16px] px-6 py-5 shadow-md">

            <span className="font-mono text-xs tracking-widest uppercase text-civ-cobalt">
              Landslide Risk Monitoring System
            </span>

            <h1 className="text-3xl md:text-4xl font-bold text-civ-ink text-balance">
              Welcome to Trinetra Early Warning Portal
            </h1>

            <p className="text-sm md:text-base text-civ-muted text-pretty">
              Continuous AI-assisted landslide risk monitoring and public safety advisories for the
              North Eastern Region of India.
            </p>
          </div>

          {/* Portal Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">

            {/* Authority Portal */}
            <article className="relative overflow-hidden h-full bg-civ-surface/95 border border-civ-border hover:border-civ-cobalt rounded-[16px] p-8 shadow-sm flex flex-col justify-between gap-6 transition-colors">

              <ShieldCheck
                className="pointer-events-none select-none absolute -right-4 -top-4 w-36 h-36 text-civ-cobalt/5"
                strokeWidth={1.25}
                aria-hidden="true"
              />

              <div className="relative flex flex-col items-center text-center gap-4">

                <div className="w-14 h-14 rounded-[16px] bg-civ-cobalt-tint text-civ-cobalt flex items-center justify-center">
                  <ShieldCheck className="w-7 h-7" />
                </div>

                <div>
                  <h2 className="text-2xl font-bold tracking-wide text-civ-ink">
                    AUTHORITY
                  </h2>
                  <p className="text-xs font-semibold text-civ-cobalt mt-1">
                    Government &amp; Disaster-Management Officials
                  </p>
                </div>

                <p className="text-sm text-civ-muted text-pretty max-w-sm">
                  Sign in to inspect regional grid telemetry, model-generated risk forecasts, and
                  coordinate official emergency responses.
                </p>
              </div>

              <Link
                href="/authority/login"
                className="relative w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[10px] bg-civ-cobalt text-civ-surface text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <span>Sign In to Authority Portal</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </article>

            {/* Citizen Portal */}
            <article className="relative overflow-hidden h-full bg-civ-surface/95 border border-civ-border hover:border-civ-teal rounded-[16px] p-8 shadow-sm flex flex-col justify-between gap-6 transition-colors">

              <Globe
                className="pointer-events-none select-none absolute -right-4 -top-4 w-36 h-36 text-civ-teal/5"
                strokeWidth={1.25}
                aria-hidden="true"
              />

              <div className="relative flex flex-col items-center text-center gap-4">

                <div className="w-14 h-14 rounded-[16px] bg-civ-teal-tint text-civ-teal flex items-center justify-center">
                  <Globe className="w-7 h-7" />
                </div>

                <div>
                  <h2 className="text-2xl font-bold tracking-wide text-civ-ink">
                    CITIZEN
                  </h2>
                  <p className="text-xs font-semibold text-civ-teal mt-1">
                    General Public &amp; Local Communities
                  </p>
                </div>

                <p className="text-sm text-civ-muted text-pretty max-w-sm">
                  View easy-to-read landslide risk maps, check specific coordinates near you, and
                  access essential safety guidance.
                </p>
              </div>

              <Link
                href="/citizen"
                className="relative w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[10px] bg-civ-teal text-civ-surface text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <span>Enter Citizen Portal</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </article>

          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 bg-civ-surface/80 backdrop-blur-md border-t border-civ-border/80 py-4 px-4 text-center">
        <p className="font-mono text-[11px] tracking-widest text-civ-muted uppercase">
          Trinetra · AI-Assisted Landslide Risk Monitoring for the North Eastern Region
        </p>
      </footer>

    </div>
  );
}
