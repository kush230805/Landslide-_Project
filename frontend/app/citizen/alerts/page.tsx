'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { BellRing, Check, CheckCheck, Megaphone, ShieldAlert } from 'lucide-react';
import { usePortal } from '@/components/citizen/PortalProvider';
import { MonitoringLocation } from '@/lib/portal-data';

const SEVERITY_FILTERS = ['All', 'Red Alert', 'Orange Alert', 'Yellow Watch'] as const;
const STATE_FILTERS: Array<'All' | MonitoringLocation['state']> = [
  'All',
  'Sikkim',
  'Assam',
  'Nagaland',
  'Mizoram',
  'Meghalaya',
  'Arunachal Pradesh',
  'Manipur',
  'Tripura',
];

export default function AlertsPage() {
  const {
    warnings,
    unreadWarningCount,
    toggleAcknowledgeWarning,
    acknowledgeAllWarnings,
    profile,
    updateProfile,
  } = usePortal();

  const [severityFilter, setSeverityFilter] =
    useState<(typeof SEVERITY_FILTERS)[number]>('All');
  const [stateFilter, setStateFilter] = useState<'All' | MonitoringLocation['state']>('All');

  const filteredWarnings = useMemo(() => {
    return warnings.filter((w) => {
      if (severityFilter !== 'All' && w.severity !== severityFilter) return false;
      if (stateFilter !== 'All' && w.state !== stateFilter) return false;
      return true;
    });
  }, [warnings, severityFilter, stateFilter]);

  return (
    <main className="flex-1 px-4 lg:px-6 py-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-label text-[12px] font-semibold uppercase tracking-wide text-light-tertiary">
              Official SDMA Advisories &amp; Citizen Bulletins
            </p>
            <h1 className="font-headline text-[28px] leading-[34px] font-bold text-light-on-surface mt-1">
              Regional Alerts Center
            </h1>
            <p className="font-body text-[14px] text-light-on-surface-variant mt-1">
              Official government disaster management bulletins across all 8 North Eastern States. Separate from AI probability estimates.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {unreadWarningCount > 0 && (
              <button
                type="button"
                onClick={acknowledgeAllWarnings}
                className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:opacity-95 cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" aria-hidden="true" />
                <span>Acknowledge All ({unreadWarningCount})</span>
              </button>
            )}
            <Link
              href="/safety"
              className="px-4 py-2 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:bg-light-surface-container-high"
            >
              Safety &amp; Shelters
            </Link>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {SEVERITY_FILTERS.map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`px-3.5 py-1.5 rounded-full font-label text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  severityFilter === sev
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="alert-state-select"
              className="font-label text-[12px] font-semibold text-light-on-surface-variant"
            >
              State:
            </label>
            <select
              id="alert-state-select"
              value={stateFilter}
              onChange={(e) =>
                setStateFilter(e.target.value as 'All' | MonitoringLocation['state'])
              }
              className="rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 font-label text-[12px] font-semibold text-light-on-surface"
            >
              {STATE_FILTERS.map((st) => (
                <option key={st} value={st}>
                  {st === 'All' ? 'All 8 NER States' : st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Warnings List */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            {filteredWarnings.length === 0 ? (
              <div className="rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-8 text-center">
                <ShieldAlert className="w-8 h-8 text-light-on-surface-variant mx-auto mb-2" />
                <p className="font-headline text-[16px] font-semibold text-light-on-surface">
                  No matching active warnings
                </p>
                <p className="font-body text-[13px] text-light-on-surface-variant mt-1">
                  Reset state or severity filters to view all regional SDMA advisories.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSeverityFilter('All');
                    setStateFilter('All');
                  }}
                  className="mt-4 px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-[12px] font-semibold cursor-pointer"
                >
                  Show All Bulletins
                </button>
              </div>
            ) : (
              filteredWarnings.map((warn) => {
                const badgeClass =
                  warn.severity === 'Red Alert'
                    ? 'bg-risk-high text-on-risk-high'
                    : warn.severity === 'Orange Alert'
                      ? 'bg-risk-moderate-container text-on-risk-moderate-container'
                      : 'bg-light-secondary-container text-light-on-secondary-container';
                return (
                  <article
                    key={warn.id}
                    className={`rounded-2xl bg-light-surface-container-lowest border p-6 flex flex-col gap-3 transition-colors ${
                      warn.acknowledged
                        ? 'border-light-outline-variant opacity-90'
                        : 'border-risk-moderate shadow-sm'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Megaphone className="w-5 h-5 text-light-tertiary" aria-hidden="true" />
                        <span className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                          {warn.state} · {warn.district}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-3 py-1 rounded-full font-label text-[11px] font-semibold ${badgeClass}`}
                        >
                          {warn.severity}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleAcknowledgeWarning(warn.id)}
                          className={`px-3 py-1 rounded-full font-label text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            warn.acknowledged
                              ? 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant'
                              : 'bg-light-primary text-light-on-primary'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{warn.acknowledged ? 'Acknowledged' : 'Mark Read'}</span>
                        </button>
                      </div>
                    </div>

                    <h2 className="font-headline text-[19px] leading-[25px] font-semibold text-light-on-surface">
                      {warn.title}
                    </h2>
                    <p className="font-body text-[14px] leading-[20px] text-light-on-surface-variant">
                      {warn.summary}
                    </p>

                    <div className="rounded-xl bg-light-surface-container-low p-3 text-[13px] font-body text-light-on-surface">
                      <strong>Relief Shelter Status:</strong> {warn.shelterNote}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant text-[12px] text-light-on-surface-variant">
                      <span>
                        Authority: <strong className="text-light-on-surface">{warn.authority}</strong>
                      </span>
                      <span className="font-mono text-[11px] tabular-nums">
                        Issued {warn.issuedAt} · Valid until {warn.validUntil}
                      </span>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Right Rail: Subscription & Delivery */}
          <aside className="lg:col-span-4 rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <BellRing className="w-5 h-5 text-light-primary" aria-hidden="true" />
              <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
                Citizen Alert Delivery
              </h2>
            </div>
            <p className="font-body text-[13px] text-light-on-surface-variant">
              Receive SDMA bulletins and AI slope threshold warnings for your saved locations ({profile.phone}).
            </p>

            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-light-surface-container-low cursor-pointer">
              <div>
                <p className="font-label text-[13px] font-semibold text-light-on-surface">
                  SMS Emergency Broadcasts
                </p>
                <p className="font-body text-[12px] text-light-on-surface-variant">
                  Works without mobile data during heavy storms
                </p>
              </div>
              <input
                type="checkbox"
                checked={profile.smsAlerts}
                onChange={(e) => updateProfile({ smsAlerts: e.target.checked })}
                className="w-4 h-4 accent-[#003633]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-light-surface-container-low cursor-pointer">
              <div>
                <p className="font-label text-[13px] font-semibold text-light-on-surface">
                  Browser Push Alerts
                </p>
                <p className="font-body text-[12px] text-light-on-surface-variant">
                  Instant notice when risk crosses threshold
                </p>
              </div>
              <input
                type="checkbox"
                checked={profile.pushAlerts}
                onChange={(e) => updateProfile({ pushAlerts: e.target.checked })}
                className="w-4 h-4 accent-[#003633]"
              />
            </label>

            <Link
              href="/profile"
              className="w-full py-2.5 px-4 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold text-center hover:bg-light-surface-container-high"
            >
              Manage Saved Locations &amp; Profile
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
