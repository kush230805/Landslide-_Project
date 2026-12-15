'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Compass,
  Eye,
  LocateFixed,
  Map as MapIcon,
  Megaphone,
  Phone,
  ShieldAlert,
} from 'lucide-react';
import { motion } from 'motion/react';
import hillsideImg from '@/public/assets/hillside_rain_house_1797161484411.jpg';
import { usePortal } from './PortalProvider';
import RiskGauge from './RiskGauge';
import { RISK_CONFIG, RiskLevel } from '@/lib/portal-data';

const PREVIEW_LEVELS: Array<{ level: RiskLevel; label: string }> = [
  { level: 'low', label: 'Low' },
  { level: 'moderate', label: 'Moderate' },
  { level: 'high', label: 'High' },
  { level: 'critical', label: 'Critical' },
];

export default function HomeDashboard() {
  const {
    locations,
    activeLocation,
    activeRiskLevel,
    activeRiskProb,
    previewRiskOverride,
    setPreviewRiskOverride,
    selectLocation,
    runQuickCheck,
    savedLocationIds,
    defaultFallbackId,
    recentChecks,
    warnings,
    profile,
    setSosModalOpen,
    detectGpsLocation,
    gpsStatus,
  } = usePortal();

  const [quickTown, setQuickTown] = useState('Aizawl, Mizoram');
  const [quickLat, setQuickLat] = useState('23.7271° N');
  const [quickLon, setQuickLon] = useState('92.7176° E');
  const [checkFeedback, setCheckFeedback] = useState<string | null>(null);

  const riskMeta = RISK_CONFIG[activeRiskLevel];

  const featuredWarning = useMemo(() => {
    return (
      warnings.find((w) => w.state === activeLocation.state && !w.acknowledged) ||
      warnings.find((w) => w.state === activeLocation.state) ||
      warnings[0]
    );
  }, [warnings, activeLocation.state]);

  const savedLocations = useMemo(() => {
    const ids = Array.from(new Set([defaultFallbackId, ...savedLocationIds]));
    return ids
      .map((id) => locations.find((l) => l.id === id))
      .filter((l): l is NonNullable<typeof l> => Boolean(l));
  }, [locations, savedLocationIds, defaultFallbackId]);

  const handleQuickCheckSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = runQuickCheck(quickTown, quickLat, quickLon);
    setCheckFeedback(`Checked ${result.name}: ${result.riskProb}% (${RISK_CONFIG[result.riskLevel].badgeLabel})`);
    setTimeout(() => setCheckFeedback(null), 3500);
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Colored Dynamic Risk Hero Banner */}
      <header
        id="web-hero-header"
        className={`${riskMeta.bgClass} ${riskMeta.textClass} pt-6 pb-24 px-4 lg:px-6 transition-colors duration-150`}
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-headline text-[24px] sm:text-[28px] leading-[34px] font-bold tracking-[-0.2px]">
                Hello, {profile.name}!
              </h1>
              <span className="px-3 py-1 rounded-full bg-light-surface-container-lowest text-light-on-surface font-label text-[11px] font-semibold inline-flex items-center gap-1.5">
                <LocateFixed className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                <span id="web-loc-source">{activeLocation.sourceLabel}</span>
              </span>
            </div>
            <p className="font-body text-[14px] mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 opacity-95">
              <span id="web-loc-name" className="font-medium">
                {activeLocation.name}
              </span>
              <span aria-hidden="true">·</span>
              <span id="web-loc-coords" className="font-mono text-[13px] tabular-nums">
                Grid {activeLocation.gridId} ({activeLocation.latLabel}, {activeLocation.lonLabel})
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeLocation.updatedAgo}</span>
            </p>
          </div>

          {/* Risk State Preview Switcher */}
          <div className="flex items-center gap-1 bg-light-surface-container-lowest text-light-on-surface p-1 rounded-full shadow-xs">
            <span className="font-label text-[11px] font-semibold px-2.5 whitespace-nowrap">
              Preview Risk:
            </span>
            {PREVIEW_LEVELS.map(({ level, label }) => {
              const cfg = RISK_CONFIG[level];
              const isSelected = activeRiskLevel === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() =>
                    setPreviewRiskOverride(previewRiskOverride === level ? null : level)
                  }
                  aria-pressed={isSelected}
                  className={`px-2.5 py-1 rounded-full font-label text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    cfg.containerClass
                  } ${cfg.onContainerClass} ${
                    isSelected ? 'ring-2 ring-light-on-surface ring-offset-1' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Web Content Overlapping Hero Banner */}
      <main className="flex-1 px-4 lg:px-6 -mt-16 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="max-w-7xl mx-auto flex flex-col gap-6"
        >
          {/* Row 1: Main Risk Card (5 cols) + Official Warning & Regional Map Card (7 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Left 5 Cols: Main Risk Status Card */}
            <section
              aria-label="Main Landslide Risk Status"
              className="lg:col-span-5 rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant shadow-md p-6 flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-label text-[11px] font-semibold uppercase tracking-wide text-light-on-surface-variant">
                    AI Landslide Risk Estimate
                  </p>
                  <div className="flex items-center gap-2.5 mt-1">
                    <span
                      id="web-risk-prob"
                      className="font-display text-[44px] leading-[48px] font-bold tracking-[-0.5px] text-light-on-surface tabular-nums"
                    >
                      {activeRiskProb}%
                    </span>
                    <span
                      id="web-risk-badge"
                      className={`px-3 py-1 rounded-full ${riskMeta.bgClass} ${riskMeta.textClass} font-label text-[11px] font-semibold whitespace-nowrap`}
                    >
                      {riskMeta.badgeLabel}
                    </span>
                  </div>
                  <p
                    id="web-risk-grid"
                    className="font-mono text-[11px] text-light-on-surface-variant mt-1 tabular-nums"
                  >
                    Grid {activeLocation.gridId} · 20:00 IST
                  </p>
                </div>

                <div className="w-32 h-24 rounded-lg overflow-hidden shrink-0 bg-light-surface-container-low border border-light-outline-variant">
                  <Image
                    src={hillsideImg}
                    alt="Hillside home in monsoon rain"
                    width={128}
                    height={96}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    priority
                  />
                </div>
              </div>

              <div className="border-t border-dashed border-light-outline-variant" />

              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <h2
                    id="web-risk-heading"
                    className="font-headline text-[20px] leading-[26px] font-semibold text-light-on-surface"
                  >
                    {riskMeta.heading}
                  </h2>
                  <p
                    id="web-risk-desc"
                    className="font-body text-[14px] leading-[20px] text-light-on-surface-variant mt-1 text-pretty"
                  >
                    {riskMeta.description}
                  </p>
                </div>
                <RiskGauge angle={riskMeta.needleAngle} />
              </div>

              {/* Key Contributing Factors */}
              <div className="grid grid-cols-3 gap-2 rounded-lg bg-light-surface-container-low p-3">
                <div>
                  <p className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                    24h Rainfall
                  </p>
                  <p className="font-mono text-[13px] font-medium text-light-on-surface tabular-nums mt-0.5">
                    {activeLocation.rainfall24h} mm
                  </p>
                </div>
                <div>
                  <p className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                    Slope Angle
                  </p>
                  <p className="font-mono text-[13px] font-medium text-light-on-surface tabular-nums mt-0.5">
                    {activeLocation.slopeLabel}
                  </p>
                </div>
                <div>
                  <p className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                    Soil Moisture
                  </p>
                  <p className="font-label text-[12px] font-semibold text-on-risk-high-container mt-0.5">
                    {activeLocation.soilMoisture}
                  </p>
                </div>
              </div>

              <button
                id="web-sos-btn"
                type="button"
                onClick={() => setSosModalOpen(true)}
                className={`w-full py-3 rounded-full ${riskMeta.bgClass} ${riskMeta.textClass} font-label text-[14px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity cursor-pointer`}
              >
                <Phone className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>Emergency SOS · {activeLocation.helpline}</span>
              </button>
            </section>

            {/* Right 7 Cols: Official Warning + Explore Regional Risk Map */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              {/* Official Warning Card */}
              <section
                aria-label="Active Official Warning"
                className="rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant shadow-md p-6 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Megaphone
                      className="w-[22px] h-[22px] text-light-tertiary shrink-0"
                      aria-hidden="true"
                    />
                    <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-light-on-surface">
                      Official Government Warning (Separate from AI Estimate)
                    </h2>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full font-label text-[11px] font-semibold whitespace-nowrap ${
                      featuredWarning.severity === 'Red Alert'
                        ? 'bg-risk-high-container text-on-risk-high-container'
                        : 'bg-risk-moderate-container text-on-risk-moderate-container'
                    }`}
                  >
                    {featuredWarning.severity} · Active
                  </span>
                </div>

                <div>
                  <h3 className="font-headline text-[20px] leading-[26px] font-semibold text-light-on-surface">
                    {featuredWarning.title}
                  </h3>
                  <p className="font-body text-[14px] leading-[20px] text-light-on-surface-variant mt-1 text-pretty">
                    {featuredWarning.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline-variant">
                  <p className="font-body text-[12px] text-light-on-surface-variant">
                    Issuing Authority:{' '}
                    <strong className="text-light-on-surface">{featuredWarning.authority}</strong> ·
                    Valid until {featuredWarning.validUntil}
                  </p>
                  <Link
                    href="/alerts"
                    className="px-3.5 py-2 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-[12px] font-semibold hover:bg-light-surface-container-high transition-colors whitespace-nowrap shrink-0"
                  >
                    View All Warnings
                  </Link>
                </div>
              </section>

              {/* Explore Regional Risk Map Card */}
              <section
                aria-label="Explore Regional Risk Map"
                className="flex-1 rounded-2xl bg-light-primary-container text-light-on-primary-container p-6 flex items-center justify-between gap-6"
              >
                <div className="flex flex-col gap-2">
                  <span className="font-label text-[11px] font-semibold uppercase tracking-wide opacity-90">
                    Full-Page GIS Monitoring
                  </span>
                  <h2 className="font-headline text-[20px] leading-[26px] font-semibold text-light-on-primary">
                    Explore Regional Risk Map
                  </h2>
                  <p className="font-body text-[14px] leading-[20px] opacity-95 max-w-lg text-pretty">
                    Explore landslide risk across all 8 states of the North Eastern Region, inspect
                    12 km PostGIS grid cells, and search districts on the dedicated interactive map
                    page.
                  </p>
                  <div className="pt-1">
                    <Link
                      href="/map"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-light-surface-container-lowest text-light-primary font-label text-[14px] font-semibold hover:bg-light-surface-container-low transition-colors whitespace-nowrap"
                    >
                      <MapIcon className="w-5 h-5" aria-hidden="true" />
                      <span>View Full NER Map</span>
                    </Link>
                  </div>
                </div>
                <div className="hidden sm:flex w-20 h-20 rounded-2xl bg-light-primary text-light-on-primary items-center justify-center shrink-0">
                  <Compass className="w-10 h-10" aria-hidden="true" />
                </div>
              </section>
            </div>
          </div>

          {/* Row 2: 3-Column Rich Functionality Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
            {/* Col 1: Quick Location Risk Check */}
            <section
              aria-label="Quick Location Risk Check"
              className="rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
                  Quick Location Check
                </h2>
                <Link
                  href="/monitor"
                  className="font-label text-[11px] font-semibold text-light-primary hover:underline whitespace-nowrap"
                >
                  Full Tool →
                </Link>
              </div>
              <form onSubmit={handleQuickCheckSubmit} className="flex-1 flex flex-col gap-2">
                <input
                  type="text"
                  value={quickTown}
                  onChange={(e) => setQuickTown(e.target.value)}
                  aria-label="Town or district name"
                  placeholder="Town or district name"
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-[12px] text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={quickLat}
                    onChange={(e) => setQuickLat(e.target.value)}
                    aria-label="Latitude"
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono text-[11px] text-light-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-light-primary"
                  />
                  <input
                    type="text"
                    value={quickLon}
                    onChange={(e) => setQuickLon(e.target.value)}
                    aria-label="Longitude"
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono text-[11px] text-light-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </div>
                {checkFeedback && (
                  <p className="font-label text-[11px] font-semibold text-light-primary">
                    {checkFeedback}
                  </p>
                )}
                {gpsStatus && (
                  <p className="font-label text-[11px] font-semibold text-light-primary">
                    {gpsStatus}
                  </p>
                )}
                <div className="flex items-center gap-2 mt-auto pt-1">
                  <button
                    type="submit"
                    className="flex-1 py-2 px-3 rounded-full bg-light-primary text-light-on-primary font-label text-[12px] font-semibold text-center hover:opacity-95 cursor-pointer whitespace-nowrap"
                  >
                    Check Risk
                  </button>
                  <button
                    type="button"
                    onClick={detectGpsLocation}
                    className="py-2 px-3 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-[11px] font-semibold hover:bg-light-surface-container-high cursor-pointer whitespace-nowrap"
                  >
                    Use GPS
                  </button>
                </div>
              </form>
            </section>

            {/* Col 2: Saved Locations & Fallback */}
            <section
              aria-label="Saved Locations"
              className="rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
                  Saved Locations
                </h2>
                <Link
                  href="/profile"
                  className="font-label text-[11px] font-semibold text-light-primary hover:underline whitespace-nowrap"
                >
                  Manage →
                </Link>
              </div>
              <div className="flex flex-col gap-2">
                {savedLocations.slice(0, 3).map((loc) => {
                  const cfg = RISK_CONFIG[loc.riskLevel];
                  const isFallback = loc.id === defaultFallbackId;
                  const isSelected = activeLocation.id === loc.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() =>
                        selectLocation(
                          loc.id,
                          isFallback
                            ? 'Saved Profile Location — Used as fallback'
                            : `Saved Location — ${loc.district}`
                        )
                      }
                      className={`w-full rounded-xl bg-light-surface-container-low p-3 flex items-center justify-between gap-2 text-left transition-colors hover:bg-light-surface-container cursor-pointer ${
                        isSelected ? 'ring-1 ring-light-primary' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-label text-[12px] font-semibold text-light-on-surface truncate">
                          {loc.name}
                        </p>
                        <p className="font-body text-[12px] text-light-on-surface-variant truncate">
                          {isFallback ? 'Default Profile Fallback' : `Grid ${loc.gridId}`}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full ${cfg.containerClass} ${cfg.onContainerClass} font-label text-[11px] font-semibold tabular-nums shrink-0`}
                      >
                        {loc.riskProb}% {cfg.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Col 3: Recent Risk Checks */}
            <section
              aria-label="Recent Risk History"
              className="rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
                  Recent Risk Checks
                </h2>
                <span className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                  Last 24h
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                {recentChecks.slice(0, 3).map((chk, idx) => {
                  const cfg = RISK_CONFIG[chk.riskLevel];
                  return (
                    <button
                      key={chk.id}
                      type="button"
                      onClick={() =>
                        selectLocation(chk.locationId, 'Recent Risk Check — Selected from history')
                      }
                      className={`w-full flex items-center justify-between py-1.5 text-left hover:bg-light-surface-container-low rounded-lg px-1.5 transition-colors cursor-pointer ${
                        idx < Math.min(recentChecks.length, 3) - 1
                          ? 'border-b border-light-outline-variant'
                          : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-label text-[12px] font-semibold text-light-on-surface truncate">
                          {chk.name}
                        </p>
                        <p className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                          {chk.gridId} · {chk.timeAgo}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full ${cfg.containerClass} ${cfg.onContainerClass} font-label text-[11px] font-semibold tabular-nums shrink-0`}
                      >
                        {chk.riskProb}% {cfg.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Row 3: Safety Guidelines & Emergency Preparedness (2-Column) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section
              aria-label="Landslide Warning Signs"
              className="rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Eye className="w-5 h-5 text-risk-moderate shrink-0" aria-hidden="true" />
                  <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
                    Early Landslide Warning Signs
                  </h2>
                </div>
                <Link
                  href="/safety"
                  className="font-label text-[12px] font-semibold text-light-primary hover:underline whitespace-nowrap"
                >
                  Full Safety Guide →
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-body text-[12px] text-light-on-surface-variant">
                <div className="rounded-xl bg-light-surface-container-lowest p-3 border border-light-outline-variant">
                  New cracks in house walls, foundations, or paved hillside roads.
                </div>
                <div className="rounded-xl bg-light-surface-container-lowest p-3 border border-light-outline-variant">
                  Sudden muddy water, debris, or abrupt drop in hill stream flow.
                </div>
              </div>
            </section>

            <section
              aria-label="Emergency Helplines and Shelters"
              className="rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-risk-high shrink-0" aria-hidden="true" />
                  <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
                    Emergency Helplines &amp; Nearest Shelter
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSosModalOpen(true)}
                  className="font-label text-[12px] font-semibold text-risk-high hover:underline cursor-pointer whitespace-nowrap"
                >
                  Open SOS →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-light-surface-container-lowest p-3 border border-light-outline-variant">
                  <p className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                    State Disaster Control
                  </p>
                  <p className="font-mono text-[16px] font-medium text-light-on-surface tabular-nums mt-1">
                    {activeLocation.helpline}
                  </p>
                </div>
                <div className="rounded-xl bg-light-surface-container-lowest p-3 border border-light-outline-variant">
                  <p className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                    Nearest Relief Shelter
                  </p>
                  <p className="font-body text-[12px] text-light-on-surface mt-1">
                    {activeLocation.nearestShelter} ({activeLocation.shelterDistanceKm} km)
                  </p>
                </div>
              </div>
            </section>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
