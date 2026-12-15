'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Droplets,
  LocateFixed,
  Mountain,
  Phone,
  Search,
} from 'lucide-react';
import { usePortal } from '@/components/citizen/PortalProvider';
import RiskGauge from '@/components/citizen/RiskGauge';
import { RISK_CONFIG } from '@/lib/portal-data';

export default function MonitorPage() {
  const {
    locations,
    activeLocation,
    selectLocation,
    runQuickCheck,
    savedLocationIds,
    toggleSavedLocation,
    detectGpsLocation,
    setSosModalOpen,
  } = usePortal();

  const [searchQuery, setSearchQuery] = useState('');
  const [customName, setCustomName] = useState(activeLocation.name);
  const [customLat, setCustomLat] = useState(activeLocation.latLabel);
  const [customLon, setCustomLon] = useState(activeLocation.lonLabel);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return locations;
    return locations.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.state.toLowerCase().includes(q) ||
        l.gridId.toLowerCase().includes(q)
    );
  }, [locations, searchQuery]);

  const riskMeta = RISK_CONFIG[activeLocation.riskLevel];
  const isSaved = savedLocationIds.includes(activeLocation.id);

  const handleRunAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    const res = runQuickCheck(customName, customLat, customLon);
    setStatusBanner(`Assessment complete for ${res.name} (Grid ${res.gridId})`);
    setTimeout(() => setStatusBanner(null), 3500);
  };

  return (
    <main className="flex-1 px-4 lg:px-6 py-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-label text-[12px] font-semibold uppercase tracking-wide text-light-primary">
              Location Risk Assessment
            </p>
            <h1 className="font-headline text-[28px] leading-[34px] font-bold text-light-on-surface mt-1">
              Monitor Any NER Location
            </h1>
            <p className="font-body text-[14px] text-light-on-surface-variant mt-1">
              Inspect 12 km grid hazard estimates, slope geometry, and 48-hour monsoon rainfall projections.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={detectGpsLocation}
              className="px-4 py-2 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-light-surface-container-high cursor-pointer"
            >
              <LocateFixed className="w-4 h-4" aria-hidden="true" />
              <span>Detect GPS</span>
            </button>
            <Link
              href="/map"
              className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-[13px] font-semibold hover:opacity-95"
            >
              Open Regional Map
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4 Cols: Coordinate Lookup + NER Stations */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <section className="rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-3">
              <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
                Coordinate &amp; Town Assessment
              </h2>
              <form onSubmit={handleRunAssessment} className="flex flex-col gap-2.5">
                <div>
                  <label className="block font-label text-[11px] font-semibold text-light-on-surface-variant mb-1">
                    Town / District Name
                  </label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g., Aizawl, Mizoram"
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-[13px] text-light-on-surface"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-label text-[11px] font-semibold text-light-on-surface-variant mb-1">
                      Latitude
                    </label>
                    <input
                      type="text"
                      value={customLat}
                      onChange={(e) => setCustomLat(e.target.value)}
                      className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono text-[12px] text-light-on-surface tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-[11px] font-semibold text-light-on-surface-variant mb-1">
                      Longitude
                    </label>
                    <input
                      type="text"
                      value={customLon}
                      onChange={(e) => setCustomLon(e.target.value)}
                      className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono text-[12px] text-light-on-surface tabular-nums"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-full bg-light-primary text-light-on-primary font-label text-[13px] font-semibold hover:opacity-95 cursor-pointer mt-1"
                >
                  Run Landslide Risk Check
                </button>
                {statusBanner && (
                  <p className="font-label text-[12px] font-semibold text-light-primary inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{statusBanner}</span>
                  </p>
                )}
              </form>
            </section>

            <section className="rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
                  NER Monitoring Grids
                </h2>
                <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                  {filteredLocations.length} grids
                </span>
              </div>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter state, town, or grid ID"
                  aria-label="Filter monitoring grids"
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low pl-9 pr-3 py-2 font-body text-[13px] text-light-on-surface"
                />
              </div>

              <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
                {filteredLocations.map((loc) => {
                  const cfg = RISK_CONFIG[loc.riskLevel];
                  const isActive = loc.id === activeLocation.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        selectLocation(loc.id, `Selected Station — ${loc.state}`);
                        setCustomName(loc.name);
                        setCustomLat(loc.latLabel);
                        setCustomLon(loc.lonLabel);
                      }}
                      className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-light-secondary-container/50 border-light-primary'
                          : 'bg-light-surface-container-low border-light-outline-variant hover:bg-light-surface-container'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-label text-[13px] font-semibold text-light-on-surface truncate">
                          {loc.name}
                        </p>
                        <p className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                          {loc.gridId} · {loc.state}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums shrink-0 ${cfg.containerClass} ${cfg.onContainerClass}`}
                      >
                        {loc.riskProb}% {cfg.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right 8 Cols: Detailed Telemetry & 48h Forecast */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            <section className="rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant shadow-sm p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full ${riskMeta.bgClass} ${riskMeta.textClass} font-label text-[11px] font-semibold`}
                    >
                      {riskMeta.badgeLabel}
                    </span>
                    <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                      Grid {activeLocation.gridId} · {activeLocation.latLabel}, {activeLocation.lonLabel}
                    </span>
                  </div>
                  <h2 className="font-headline text-[24px] font-bold text-light-on-surface mt-2">
                    {activeLocation.name}
                  </h2>
                  <p className="font-body text-[14px] text-light-on-surface-variant mt-1 max-w-2xl">
                    {riskMeta.description}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-label text-[11px] font-semibold uppercase text-light-on-surface-variant">
                      Probability
                    </p>
                    <p className="font-display text-[40px] leading-[44px] font-bold text-light-on-surface tabular-nums">
                      {activeLocation.riskProb}%
                    </p>
                  </div>
                  <RiskGauge angle={riskMeta.needleAngle} size="md" />
                </div>
              </div>

              {/* 6-Factor Geotechnical Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-light-surface-container-low p-3.5 border border-light-outline-variant">
                  <p className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                    24h Rainfall
                  </p>
                  <p className="font-mono text-[16px] font-medium text-light-on-surface tabular-nums mt-1">
                    {activeLocation.rainfall24h} mm
                  </p>
                </div>
                <div className="rounded-xl bg-light-surface-container-low p-3.5 border border-light-outline-variant">
                  <p className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                    Slope Angle
                  </p>
                  <p className="font-mono text-[16px] font-medium text-light-on-surface tabular-nums mt-1">
                    {activeLocation.slopeLabel}
                  </p>
                </div>
                <div className="rounded-xl bg-light-surface-container-low p-3.5 border border-light-outline-variant">
                  <p className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                    Soil Moisture
                  </p>
                  <p className="font-label text-[15px] font-semibold text-light-on-surface mt-1">
                    {activeLocation.soilMoisture}
                  </p>
                </div>
                <div className="rounded-xl bg-light-surface-container-low p-3.5 border border-light-outline-variant">
                  <p className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                    Bedrock Lithology
                  </p>
                  <p className="font-body text-[13px] font-medium text-light-on-surface mt-1">
                    {activeLocation.lithology}
                  </p>
                </div>
                <div className="rounded-xl bg-light-surface-container-low p-3.5 border border-light-outline-variant">
                  <p className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                    Elevation &amp; Drainage
                  </p>
                  <p className="font-mono text-[13px] font-medium text-light-on-surface tabular-nums mt-1">
                    {activeLocation.elevationM} m · {activeLocation.drainageDensity}
                  </p>
                </div>
                <div className="rounded-xl bg-light-surface-container-low p-3.5 border border-light-outline-variant">
                  <p className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                    Land Cover
                  </p>
                  <p className="font-body text-[13px] font-medium text-light-on-surface mt-1">
                    {activeLocation.landCover}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline-variant">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSavedLocation(activeLocation.id)}
                    className={`px-4 py-2 rounded-full font-label text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      isSaved
                        ? 'bg-light-secondary-container text-light-on-secondary-container'
                        : 'bg-light-surface-container-low border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    {isSaved ? (
                      <>
                        <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                        <span>Saved to Profile</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-4 h-4" aria-hidden="true" />
                        <span>Save Location</span>
                      </>
                    )}
                  </button>
                  <Link
                    href="/"
                    className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-[13px] font-semibold hover:opacity-95"
                  >
                    View on Home Dashboard
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={() => setSosModalOpen(true)}
                  className="px-4 py-2 rounded-full bg-risk-high-container text-on-risk-high-container font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>Shelter &amp; SOS ({activeLocation.helpline})</span>
                </button>
              </div>
            </section>

            {/* 48-Hour Rainfall & Risk Forecast */}
            <section className="rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Droplets className="w-5 h-5 text-light-primary" aria-hidden="true" />
                  <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                    48-Hour Rainfall &amp; Hazard Trajectory
                  </h2>
                </div>
                <span className="font-label text-[12px] text-light-on-surface-variant">
                  Nearest Relief Shelter: {activeLocation.nearestShelter} ({activeLocation.shelterDistanceKm} km)
                </span>
              </div>

              <div className="grid grid-cols-9 gap-2 items-end pt-4 pb-2 border-b border-light-outline-variant">
                {activeLocation.forecast48h.map((pt) => {
                  const barHeight = Math.max(18, Math.round((pt.riskPct / 100) * 140));
                  const barColor =
                    pt.riskPct >= 80
                      ? 'bg-risk-critical'
                      : pt.riskPct >= 60
                        ? 'bg-risk-high'
                        : pt.riskPct >= 35
                          ? 'bg-risk-moderate'
                          : 'bg-risk-low';
                  return (
                    <div key={pt.hour} className="flex flex-col items-center gap-1.5">
                      <span className="font-mono text-[11px] font-medium text-light-on-surface tabular-nums">
                        {pt.riskPct}%
                      </span>
                      <div className="w-full max-w-[38px] h-[148px] rounded-lg bg-light-surface-container-low flex items-end overflow-hidden p-1">
                        <div
                          className={`w-full rounded-md ${barColor} transition-all duration-200`}
                          style={{ height: `${barHeight}px` }}
                          title={`${pt.hour}: ${pt.riskPct}% risk · ${pt.rainMm} mm/6h`}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                        {pt.rainMm}mm
                      </span>
                      <span className="font-label text-[11px] font-semibold text-light-on-surface">
                        {pt.hour}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 font-body text-[12px] text-light-on-surface-variant">
                <span className="inline-flex items-center gap-1.5">
                  <Mountain className="w-4 h-4 text-light-primary" aria-hidden="true" />
                  12 km PostGIS grid susceptibility model calibrated for {activeLocation.state} terrain
                </span>
                <span>Bar height reflects hourly hazard index; rainfall shown in mm / 6h</span>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
