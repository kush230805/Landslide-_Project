'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Check,
  Copy,
  LocateFixed,
  MapPin,
  Menu,
  Mountain,
  Navigation,
  Phone,
  ShieldAlert,
  X,
} from 'lucide-react';
import { usePortal } from './PortalProvider';
import { RISK_CONFIG } from '@/lib/portal-data';

const NAV_ITEMS = [
  { href: '/citizen', label: 'Home' },
  { href: '/citizen/monitor', label: 'Monitor' },
  { href: '/citizen/alerts', label: 'Alerts', showBadge: true },
  { href: '/citizen/safety', label: 'Safety' },
  { href: '/citizen/map', label: 'Regional Risk Map' },
];

export default function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    locations,
    activeLocation,
    activeRiskLevel,
    savedLocationIds,
    defaultFallbackId,
    unreadWarningCount,
    profile,
    isLocationModalOpen,
    setLocationModalOpen,
    isSosModalOpen,
    setSosModalOpen,
    selectLocation,
    detectGpsLocation,
    gpsStatus,
  } = usePortal();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copiedCoords, setCopiedCoords] = useState(false);

  const riskMeta = RISK_CONFIG[activeRiskLevel];

  const handleCopyCoords = () => {
    const text = `${activeLocation.name} · Grid ${activeLocation.gridId} (${activeLocation.latLabel}, ${activeLocation.lonLabel})`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedCoords(true);
    setTimeout(() => setCopiedCoords(false), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      {/* Top Navigation Bar */}
      <nav
        aria-label="Primary Web Navigation"
        className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant px-4 lg:px-6 py-3"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-light-primary text-light-on-primary flex items-center justify-center">
              <Mountain className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <p className="font-headline text-[16px] font-semibold text-light-on-surface whitespace-nowrap">
                NER Landslide
              </p>
              <p className="font-label text-[11px] font-semibold text-light-on-surface-variant whitespace-nowrap">
                Citizen Portal
              </p>
            </div>
          </Link>

          {/* Center Nav Links */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-3.5 py-2 rounded-full font-label text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.showBadge && unreadWarningCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-risk-high text-on-risk-high font-label text-[11px] leading-none tabular-nums">
                      {unreadWarningCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-[12px] font-semibold hover:bg-light-surface-container-high transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Change Location</span>
            </button>

            <Link
              href="/alerts"
              aria-label="Notifications"
              className="relative w-9 h-9 rounded-full bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-light-on-surface hover:bg-light-surface-container transition-colors shrink-0"
            >
              <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
              {unreadWarningCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-risk-high"
                />
              )}
            </Link>

            <Link
              href={localStorage.getItem("access_token") ? "/profile" : "/login"}
              aria-label={`${profile.name} Profile`}
              className="inline-flex items-center gap-1.5 pl-1 pr-3 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant hover:bg-light-surface-container transition-colors shrink-0"
              >
              <span className="w-7 h-7 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-label text-[11px] font-semibold">
                {profile.initials}
              </span>

              <span className="hidden sm:inline font-label text-[12px] font-semibold text-light-on-surface whitespace-nowrap">
                {profile.shortName}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden w-9 h-9 rounded-full bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-light-on-surface"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden pt-3 pb-1 border-t border-light-outline-variant mt-3 flex flex-wrap gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-1.5 rounded-full font-label text-[12px] font-semibold inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-low text-light-on-surface-variant'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.showBadge && unreadWarningCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-risk-high text-on-risk-high text-[10px] leading-none tabular-nums">
                      {unreadWarningCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </nav>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">{children}</div>

      {/* Change Monitoring Location Modal */}
      {isLocationModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="web-loc-modal-title"
          className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4"
          onClick={() => setLocationModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2
                id="web-loc-modal-title"
                className="font-headline text-[18px] font-semibold text-light-on-surface"
              >
                Change Monitoring Location
              </h2>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                detectGpsLocation();
                setLocationModalOpen(false);
              }}
              className="w-full py-3 px-4 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer"
            >
              <LocateFixed className="w-4 h-4" aria-hidden="true" />
              <span>Use Current GPS Location</span>
            </button>

            {gpsStatus && (
              <p className="text-center font-label text-[12px] text-light-primary">{gpsStatus}</p>
            )}

            <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pt-1">
              {locations
                .filter(
                  (loc) =>
                    loc.id === defaultFallbackId || savedLocationIds.includes(loc.id)
                )
                .map((loc) => {
                  const locRisk = RISK_CONFIG[loc.riskLevel];
                  const isFallback = loc.id === defaultFallbackId;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        selectLocation(
                          loc.id,
                          isFallback
                            ? 'Saved Profile Location — Used as fallback'
                            : `Saved Location — ${loc.district}`
                        );
                        setLocationModalOpen(false);
                      }}
                      className="w-full py-3 px-4 rounded-xl bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-[13px] font-semibold text-left flex items-center justify-between gap-3 hover:bg-light-surface-container transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="truncate">
                          {loc.name}{' '}
                          {isFallback && (
                            <span className="font-normal text-light-on-surface-variant">
                              (Saved Profile Fallback)
                            </span>
                          )}
                        </p>
                        <p className="font-mono text-[11px] font-normal text-light-on-surface-variant tabular-nums">
                          Grid {loc.gridId} ({loc.latLabel}, {loc.lonLabel})
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 tabular-nums ${locRisk.containerClass} ${locRisk.onContainerClass}`}
                      >
                        {loc.riskProb}% {locRisk.shortLabel}
                      </span>
                    </button>
                  );
                })}
            </div>

            <Link
              href="/monitor"
              onClick={() => setLocationModalOpen(false)}
              className="text-center font-label text-[13px] font-semibold text-light-primary hover:underline pt-1"
            >
              Search Town or Enter Coordinates
            </Link>
          </div>
        </div>
      )}

      {/* Emergency SOS Modal */}
      {isSosModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sos-modal-title"
          className="fixed inset-0 z-50 bg-light-on-surface/55 flex items-center justify-center p-4"
          onClick={() => setSosModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-xl ${riskMeta.bgClass} ${riskMeta.textClass} flex items-center justify-center shrink-0`}
                >
                  <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="sos-modal-title"
                    className="font-headline text-[18px] font-semibold text-light-on-surface"
                  >
                    Emergency Disaster Response
                  </h2>
                  <p className="font-body text-[13px] text-light-on-surface-variant">
                    Immediate SDMA Control & Nearest Relief Camp Details
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSosModalOpen(false)}
                aria-label="Close emergency dialog"
                className="p-1.5 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-xl bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                  Share Exact Location With Responders
                </span>
                <button
                  type="button"
                  onClick={handleCopyCoords}
                  className="inline-flex items-center gap-1 font-label text-[12px] font-semibold text-light-primary hover:underline cursor-pointer"
                >
                  {copiedCoords ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy Coordinates</span>
                    </>
                  )}
                </button>
              </div>
              <p className="font-label text-[14px] font-semibold text-light-on-surface">
                {activeLocation.name}
              </p>
              <p className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                Grid {activeLocation.gridId} · {activeLocation.latLabel}, {activeLocation.lonLabel}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href="tel:1070"
                className="py-3 px-4 rounded-full bg-risk-high text-on-risk-high font-label text-[14px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>Call SDMA · 1070</span>
              </a>
              <a
                href="tel:112"
                className="py-3 px-4 rounded-full bg-light-primary text-light-on-primary font-label text-[14px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>Call National SOS · 112</span>
              </a>
            </div>

            <div className="rounded-xl border border-light-outline-variant p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-label text-[11px] font-semibold uppercase tracking-wide text-light-on-surface-variant">
                  Nearest Designated Relief Shelter
                </p>
                <p className="font-headline text-[15px] font-semibold text-light-on-surface mt-0.5">
                  {activeLocation.nearestShelter} ({activeLocation.shelterDistanceKm} km)
                </p>
                <p className="font-body text-[12px] text-light-on-surface-variant mt-0.5">
                  Move perpendicular to slope failure paths toward higher ground.
                </p>
              </div>
              <Link
                href="/safety"
                onClick={() => setSosModalOpen(false)}
                className="px-3.5 py-2 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-light-surface-container-high"
              >
                <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Safety Guide</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
