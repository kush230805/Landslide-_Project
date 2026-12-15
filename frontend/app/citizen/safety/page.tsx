'use client';

import React, { useMemo } from 'react';
import Image from 'next/image';
import {
  AlertTriangle,
  CheckSquare,
  Droplets,
  Eye,
  Phone,
  ShieldAlert,
  Square,
  Volume2,
} from 'lucide-react';
import terrainImg from '@/public/assets/ner_monsoon_terrain_1797161484723.jpg';
import { usePortal } from '@/components/citizen/PortalProvider';
import { STATE_HELPLINES } from '@/lib/portal-data';

const WARNING_SIGNS = [
  {
    title: 'New Structural or Ground Cracks',
    detail:
      'Fresh fissures appearing on plaster walls, concrete steps, retaining walls, or paved hillside roads.',
    icon: AlertTriangle,
  },
  {
    title: 'Sudden Muddy Springs or Stream Drop',
    detail:
      'Clear hillside springs turning abruptly muddy, or a hill stream suddenly dropping in volume during heavy rain.',
    icon: Droplets,
  },
  {
    title: 'Tilting Trees, Poles & Bulging Slopes',
    detail:
      'Utility poles, fence posts, or bamboo clumps leaning downhill; soil bulging at the base of a slope.',
    icon: Eye,
  },
  {
    title: 'Faint Rumbling or Cracking Sounds',
    detail:
      'Distant low rumbling, knocking boulders, or snapping tree roots upslope — evacuate immediately.',
    icon: Volume2,
  },
];

export default function SafetyPage() {
  const { checklist, toggleChecklistItem, setSosModalOpen, activeLocation } = usePortal();

  const completedCount = useMemo(
    () => checklist.filter((c) => c.completed).length,
    [checklist]
  );

  const phases: Array<'Before Monsoon' | 'During Heavy Rain' | 'After Landslide'> = [
    'Before Monsoon',
    'During Heavy Rain',
    'After Landslide',
  ];

  return (
    <main className="flex-1 px-4 lg:px-6 py-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Hero Banner */}
        <section className="relative rounded-2xl overflow-hidden border border-light-outline-variant min-h-[220px] flex items-center">
          <Image
            src={terrainImg}
            alt="Terraced monsoon mountain road in North East India"
            fill
            referrerPolicy="no-referrer"
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#003633]/92 via-[#003633]/80 to-[#003633]/45" />
          <div className="relative z-10 p-6 lg:p-8 max-w-2xl text-white flex flex-col gap-3">
            <span className="font-label text-[11px] font-semibold uppercase tracking-wide text-[#B5EDE7]">
              Citizen Preparedness · NER Monsoon Protocol
            </span>
            <h1 className="font-headline text-[28px] sm:text-[32px] leading-[36px] font-bold">
              Landslide Safety &amp; Evacuation Guide
            </h1>
            <p className="font-body text-[14px] leading-[20px] text-white/90">
              Know the early slope warning signs, maintain a 72-hour family emergency kit, and locate your nearest State Relief Shelter before heavy rain hits.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSosModalOpen(true)}
                className="px-5 py-2.5 rounded-full bg-risk-high text-on-risk-high font-label text-[13px] font-semibold inline-flex items-center gap-2 hover:opacity-95 cursor-pointer"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>Emergency SOS · {activeLocation.helpline}</span>
              </button>
              <span className="font-mono text-[12px] text-[#B5EDE7] tabular-nums">
                Nearest Shelter: {activeLocation.nearestShelter} ({activeLocation.shelterDistanceKm} km)
              </span>
            </div>
          </div>
        </section>

        {/* Early Warning Signs */}
        <section className="flex flex-col gap-3">
          <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
            Early Landslide Warning Signs
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WARNING_SIGNS.map((sign) => {
              const Icon = sign.icon;
              return (
                <div
                  key={sign.title}
                  className="rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-2"
                >
                  <div className="w-9 h-9 rounded-lg bg-risk-moderate-container text-on-risk-moderate-container flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-headline text-[16px] font-semibold text-light-on-surface mt-1">
                    {sign.title}
                  </h3>
                  <p className="font-body text-[13px] leading-[19px] text-light-on-surface-variant">
                    {sign.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive Preparedness Checklist */}
        <section className="rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
                Household Preparedness Checklist
              </h2>
              <p className="font-body text-[13px] text-light-on-surface-variant">
                Check off completed steps for your household; your progress is saved on this device.
              </p>
            </div>
            <span className="px-3.5 py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-[12px] font-semibold tabular-nums">
              {completedCount} / {checklist.length} Completed
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {phases.map((phase) => (
              <div
                key={phase}
                className="rounded-xl bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-2.5"
              >
                <h3 className="font-headline text-[15px] font-semibold text-light-primary">
                  {phase}
                </h3>
                {checklist
                  .filter((item) => item.phase === phase)
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleChecklistItem(item.id)}
                      className="w-full text-left p-3 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant flex items-start gap-2.5 hover:bg-light-surface-container transition-colors cursor-pointer"
                    >
                      {item.completed ? (
                        <CheckSquare
                          className="w-4 h-4 text-risk-low shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <Square
                          className="w-4 h-4 text-light-on-surface-variant shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      <div>
                        <p
                          className={`font-label text-[13px] font-semibold ${
                            item.completed
                              ? 'line-through text-light-on-surface-variant'
                              : 'text-light-on-surface'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="font-body text-[12px] text-light-on-surface-variant mt-0.5">
                          {item.detail}
                        </p>
                      </div>
                    </button>
                  ))}
              </div>
            ))}
          </div>
        </section>

        {/* State Disaster Management Helplines Table */}
        <section className="rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-risk-high" aria-hidden="true" />
            <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
              North Eastern Region State Disaster Helplines &amp; Primary Shelters
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant font-label text-[12px] text-light-on-surface-variant">
                  <th className="py-2.5 pr-4">State</th>
                  <th className="py-2.5 pr-4">SDMA Authority</th>
                  <th className="py-2.5 pr-4">Control Room</th>
                  <th className="py-2.5 pr-4">Emergency</th>
                  <th className="py-2.5">Primary Relief Camp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant font-body text-[13px]">
                {STATE_HELPLINES.map((row) => (
                  <tr key={row.state} className="hover:bg-light-surface-container-low">
                    <td className="py-3 pr-4 font-semibold text-light-on-surface">{row.state}</td>
                    <td className="py-3 pr-4 text-light-on-surface-variant">{row.authority}</td>
                    <td className="py-3 pr-4 font-mono text-[12px] text-light-on-surface tabular-nums">
                      {row.controlRoom}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[12px] font-semibold text-risk-high tabular-nums">
                      {row.emergency}
                    </td>
                    <td className="py-3 text-light-on-surface-variant">{row.primaryShelter}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
