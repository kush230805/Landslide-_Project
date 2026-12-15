'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  MapPin,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  User,
} from 'lucide-react';
import { usePortal } from '@/components/citizen/PortalProvider';
import { RISK_CONFIG, RiskLevel } from '@/lib/portal-data';

export default function ProfilePage() {
  const {
    locations,
    savedLocationIds,
    toggleSavedLocation,
    defaultFallbackId,
    setDefaultFallbackId,
    selectLocation,
    profile,
    updateProfile,
  } = usePortal();

  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [homeDistrict, setHomeDistrict] = useState(profile.homeDistrict);
  const [emergencyContact, setEmergencyContact] = useState(profile.emergencyContact);
  const [savedNotice, setSavedNotice] = useState(false);
  const [addLocationId, setAddLocationId] = useState('kohima');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name, phone, homeDistrict, emergencyContact });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const savedList = locations.filter(
    (loc) => loc.id === defaultFallbackId || savedLocationIds.includes(loc.id)
  );
  const addableLocations = locations.filter(
    (loc) => loc.id !== defaultFallbackId && !savedLocationIds.includes(loc.id)
  );

  return (
    <main className="flex-1 px-4 lg:px-6 py-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-label text-[12px] font-semibold uppercase tracking-wide text-light-primary">
              Account &amp; Fallback Settings
            </p>
            <h1 className="font-headline text-[28px] leading-[34px] font-bold text-light-on-surface mt-1">
              Citizen Profile &amp; Saved Locations
            </h1>
          </div>
          <Link
            href="/"
            className="px-4 py-2 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:bg-light-surface-container-high"
          >
            Back to Dashboard
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Profile Form */}
          <section className="lg:col-span-5 rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-[18px] font-bold">
                {profile.initials}
              </div>
              <div>
                <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                  {profile.name}
                </h2>
                <p className="font-body text-[13px] text-light-on-surface-variant">
                  {profile.homeDistrict}
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="flex flex-col gap-3">
              <div>
                <label className="block font-label text-[12px] font-semibold text-light-on-surface-variant mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low pl-9 pr-3 py-2 font-body text-[13px] text-light-on-surface"
                  />
                </div>
              </div>

              <div>
                <label className="block font-label text-[12px] font-semibold text-light-on-surface-variant mb-1">
                  Mobile Number (SMS Alerts)
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono text-[13px] text-light-on-surface tabular-nums"
                />
              </div>

              <div>
                <label className="block font-label text-[12px] font-semibold text-light-on-surface-variant mb-1">
                  Home Town / District
                </label>
                <input
                  type="text"
                  value={homeDistrict}
                  onChange={(e) => setHomeDistrict(e.target.value)}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-[13px] text-light-on-surface"
                />
              </div>

              <div>
                <label className="block font-label text-[12px] font-semibold text-light-on-surface-variant mb-1">
                  Family Emergency Contact
                </label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-[13px] text-light-on-surface"
                />
              </div>

              <div>
                <label className="block font-label text-[12px] font-semibold text-light-on-surface-variant mb-1">
                  Alert Notification Threshold
                </label>
                <select
                  value={profile.minAlertThreshold}
                  onChange={(e) =>
                    updateProfile({ minAlertThreshold: e.target.value as RiskLevel })
                  }
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-label text-[13px] font-semibold text-light-on-surface"
                >
                  <option value="low">All Risk Levels (15%+)</option>
                  <option value="moderate">Moderate &amp; Above (35%+)</option>
                  <option value="high">High &amp; Critical Only (60%+)</option>
                  <option value="critical">Critical Danger Only (80%+)</option>
                </select>
              </div>

              <button
                type="submit"
                className="mt-2 py-2.5 px-5 rounded-full bg-light-primary text-light-on-primary font-label text-[13px] font-semibold hover:opacity-95 cursor-pointer"
              >
                Save Profile Settings
              </button>

              {savedNotice && (
                <p className="font-label text-[12px] font-semibold text-risk-low inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Profile preferences saved.</span>
                </p>
              )}
            </form>
          </section>

          {/* Saved Locations Manager */}
          <section className="lg:col-span-7 rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                  Saved Locations &amp; Profile Fallback
                </h2>
                <p className="font-body text-[13px] text-light-on-surface-variant">
                  Your Default Profile Fallback is automatically monitored whenever GPS location is unavailable.
                </p>
              </div>
              <ShieldCheck className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
            </div>

            {addableLocations.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-light-surface-container-low border border-light-outline-variant">
                <select
                  value={addLocationId}
                  onChange={(e) => setAddLocationId(e.target.value)}
                  aria-label="Choose NER location to save"
                  className="flex-1 min-w-[200px] rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-[13px] text-light-on-surface"
                >
                  {addableLocations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.gridId})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const targetId = addableLocations.some((l) => l.id === addLocationId)
                      ? addLocationId
                      : addableLocations[0]?.id;
                    if (targetId) {
                      toggleSavedLocation(targetId);
                      const remaining = addableLocations.filter((l) => l.id !== targetId);
                      if (remaining[0]) setAddLocationId(remaining[0].id);
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Location</span>
                </button>
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              {savedList.map((loc) => {
                const cfg = RISK_CONFIG[loc.riskLevel];
                const isFallback = loc.id === defaultFallbackId;
                return (
                  <div
                    key={loc.id}
                    className="rounded-xl bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-headline text-[15px] font-semibold text-light-on-surface">
                          {loc.name}
                        </p>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${cfg.containerClass} ${cfg.onContainerClass}`}
                        >
                          {loc.riskProb}% {cfg.shortLabel}
                        </span>
                      </div>
                      <p className="font-mono text-[12px] text-light-on-surface-variant tabular-nums mt-0.5">
                        Grid {loc.gridId} · {loc.latLabel}, {loc.lonLabel}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDefaultFallbackId(loc.id)}
                        className={`px-3 py-1.5 rounded-full font-label text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          isFallback
                            ? 'bg-light-primary text-light-on-primary'
                            : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isFallback ? 'Default Fallback' : 'Set Fallback'}</span>
                      </button>

                      <Link
                        href="/"
                        onClick={() =>
                          selectLocation(
                            loc.id,
                            isFallback
                              ? 'Saved Profile Location — Used as fallback'
                              : `Saved Location — ${loc.district}`
                          )
                        }
                        className="px-3 py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Monitor</span>
                      </Link>

                      {!isFallback && (
                        <button
                          type="button"
                          onClick={() => toggleSavedLocation(loc.id)}
                          aria-label={`Remove ${loc.name}`}
                          className="p-1.5 rounded-full text-light-on-surface-variant hover:text-risk-high hover:bg-risk-high-container/50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
