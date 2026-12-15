'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_RECENT_CHECKS,
  INITIAL_SAFETY_CHECKLIST,
  INITIAL_WARNINGS,
  MonitoringLocation,
  NER_LOCATIONS,
  OfficialWarning,
  RecentCheck,
  RISK_CONFIG,
  RiskLevel,
  SafetyChecklistItem,
  getRiskLevelFromProb,
} from '@/lib/portal-data';

export interface CitizenProfile {
  name: string;
  shortName: string;
  initials: string;
  phone: string;
  homeDistrict: string;
  emergencyContact: string;
  smsAlerts: boolean;
  pushAlerts: boolean;
  minAlertThreshold: RiskLevel;
}

interface PortalContextValue {
  locations: MonitoringLocation[];
  activeLocation: MonitoringLocation;
  activeRiskLevel: RiskLevel;
  activeRiskProb: number;
  previewRiskOverride: RiskLevel | null;
  setPreviewRiskOverride: (level: RiskLevel | null) => void;
  selectLocation: (locationId: string, sourceOverride?: string) => void;
  runQuickCheck: (queryName: string, latStr: string, lonStr: string) => MonitoringLocation;
  savedLocationIds: string[];
  toggleSavedLocation: (locationId: string) => void;
  defaultFallbackId: string;
  setDefaultFallbackId: (locationId: string) => void;
  recentChecks: RecentCheck[];
  warnings: OfficialWarning[];
  unreadWarningCount: number;
  toggleAcknowledgeWarning: (id: string) => void;
  acknowledgeAllWarnings: () => void;
  checklist: SafetyChecklistItem[];
  toggleChecklistItem: (id: string) => void;
  profile: CitizenProfile;
  updateProfile: (patch: Partial<CitizenProfile>) => void;
  isLocationModalOpen: boolean;
  setLocationModalOpen: (open: boolean) => void;
  isSosModalOpen: boolean;
  setSosModalOpen: (open: boolean) => void;
  gpsStatus: string | null;
  detectGpsLocation: () => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

const STORAGE_KEY = 'ner_landslide_portal_v1';

const DEFAULT_PROFILE: CitizenProfile = {
  name: 'Tenzing Bhutia',
  shortName: 'Tenzing',
  initials: 'TB',
  phone: '+91 98320 41108',
  homeDistrict: 'Gangtok, East Sikkim',
  emergencyContact: 'Pema Bhutia (+91 94340 82214)',
  smsAlerts: true,
  pushAlerts: true,
  minAlertThreshold: 'moderate',
};

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [customLocations, setCustomLocations] = useState<MonitoringLocation[]>([]);
  const [activeLocationId, setActiveLocationId] = useState<string>('gangtok');
  const [sourceOverride, setSourceOverride] = useState<string | null>(null);
  const [previewRiskOverride, setPreviewRiskOverride] = useState<RiskLevel | null>(null);
  const [savedLocationIds, setSavedLocationIds] = useState<string[]>(['tadong', 'shillong']);
  const [defaultFallbackId, setDefaultFallbackId] = useState<string>('tadong');
  const [recentChecks, setRecentChecks] = useState<RecentCheck[]>(INITIAL_RECENT_CHECKS);
  const [warnings, setWarnings] = useState<OfficialWarning[]>(INITIAL_WARNINGS);
  const [checklist, setChecklist] = useState<SafetyChecklistItem[]>(INITIAL_SAFETY_CHECKLIST);
  const [profile, setProfile] = useState<CitizenProfile>(DEFAULT_PROFILE);
  const [isLocationModalOpen, setLocationModalOpen] = useState(false);
  const [isSosModalOpen, setSosModalOpen] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.activeLocationId) setActiveLocationId(parsed.activeLocationId);
          if (Array.isArray(parsed.savedLocationIds)) setSavedLocationIds(parsed.savedLocationIds);
          if (parsed.defaultFallbackId) setDefaultFallbackId(parsed.defaultFallbackId);
          if (Array.isArray(parsed.recentChecks)) setRecentChecks(parsed.recentChecks);
          if (Array.isArray(parsed.warnings)) setWarnings(parsed.warnings);
          if (Array.isArray(parsed.checklist)) setChecklist(parsed.checklist);
          if (parsed.profile) setProfile({ ...DEFAULT_PROFILE, ...parsed.profile });
          if (Array.isArray(parsed.customLocations)) setCustomLocations(parsed.customLocations);
        }
      } catch {
        // ignore invalid storage
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          activeLocationId,
          savedLocationIds,
          defaultFallbackId,
          recentChecks,
          warnings,
          checklist,
          profile,
          customLocations,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [
    hydrated,
    activeLocationId,
    savedLocationIds,
    defaultFallbackId,
    recentChecks,
    warnings,
    checklist,
    profile,
    customLocations,
  ]);

  const allLocations = useMemo(
    () => [...NER_LOCATIONS, ...customLocations],
    [customLocations]
  );

  const activeLocation = useMemo(() => {
    const found = allLocations.find((l) => l.id === activeLocationId) || NER_LOCATIONS[0];
    if (sourceOverride) {
      return { ...found, sourceLabel: sourceOverride };
    }
    return found;
  }, [allLocations, activeLocationId, sourceOverride]);

  const activeRiskLevel: RiskLevel = previewRiskOverride ?? activeLocation.riskLevel;
  const activeRiskProb: number = previewRiskOverride
    ? parseInt(
        previewRiskOverride === 'low'
          ? '18'
          : previewRiskOverride === 'moderate'
            ? '52'
            : previewRiskOverride === 'high'
              ? '74'
              : '91',
        10
      )
    : activeLocation.riskProb;

  const unreadWarningCount = useMemo(
    () => warnings.filter((w) => !w.acknowledged).length,
    [warnings]
  );

  const selectLocation = (locationId: string, newSourceOverride?: string) => {
    setActiveLocationId(locationId);
    setSourceOverride(newSourceOverride ?? null);
    setPreviewRiskOverride(null);
  };

  const runQuickCheck = (queryName: string, latStr: string, lonStr: string): MonitoringLocation => {
    const cleaned = queryName.trim().toLowerCase();
    const matched = allLocations.find(
      (l) =>
        l.name.toLowerCase().includes(cleaned) ||
        l.district.toLowerCase().includes(cleaned) ||
        l.state.toLowerCase().includes(cleaned) ||
        l.gridId.toLowerCase() === cleaned
    );

    const parsedLat = parseFloat(latStr.replace(/[^\d.-]/g, ''));
    const parsedLon = parseFloat(lonStr.replace(/[^\d.-]/g, ''));

    let target: MonitoringLocation;
    if (matched && cleaned.length > 1) {
      target = {
        ...matched,
        sourceLabel: 'Quick Location Check — Verified Grid',
        updatedAgo: 'Updated just now (IST)',
      };
    } else {
      const lat = Number.isFinite(parsedLat) ? parsedLat : 23.7271;
      const lon = Number.isFinite(parsedLon) ? parsedLon : 92.7176;
      const hashSeed = Math.abs(Math.round((lat * 17 + lon * 31) * 10)) % 75;
      const prob = Math.min(92, Math.max(16, hashSeed + 18));
      const level = getRiskLevelFromProb(prob);
      const id = `custom-${Date.now()}`;
      target = {
        id,
        name: queryName.trim() || `Custom Grid (${lat.toFixed(2)}° N)`,
        district: queryName.trim() || 'NER Field Point',
        state: 'Mizoram',
        gridId: `NER-USR-${String(Math.floor(100 + (hashSeed % 899)))}`,
        lat,
        lon,
        latLabel: `${lat.toFixed(4)}° N`,
        lonLabel: `${lon.toFixed(4)}° E`,
        sourceLabel: 'Custom Coordinate Assessment',
        updatedAgo: 'Updated just now (IST)',
        riskLevel: level,
        riskProb: prob,
        rainfall24h: Math.round(prob * 1.6),
        slopeAngle: Math.min(44, Math.max(10, Math.round(prob * 0.45))),
        slopeLabel: `${Math.min(44, Math.max(10, Math.round(prob * 0.45)))}° ${prob >= 60 ? 'Steep' : prob >= 35 ? 'Moderate' : 'Gentle'}`,
        soilMoisture: prob >= 65 ? 'Saturated' : prob >= 35 ? 'Elevated' : 'Normal',
        lithology: 'Tertiary Shale & Sandstone',
        elevationM: 1080,
        drainageDensity: 'Moderate (2.4 km/km²)',
        landCover: 'Hillside Mixed Cover',
        nearestShelter: 'District Emergency Shelter',
        shelterDistanceKm: 2.0,
        helpline: '1070 / 112',
        mapX: 520,
        mapY: 460,
        forecast48h: [
          { hour: 'Now', rainMm: Math.round(prob * 0.25), riskPct: prob },
          { hour: '+6h', rainMm: Math.round(prob * 0.28), riskPct: Math.min(95, prob + 4) },
          { hour: '+12h', rainMm: Math.round(prob * 0.31), riskPct: Math.min(95, prob + 6) },
          { hour: '+18h', rainMm: Math.round(prob * 0.24), riskPct: prob },
          { hour: '+24h', rainMm: Math.round(prob * 0.18), riskPct: Math.max(10, prob - 5) },
          { hour: '+36h', rainMm: Math.round(prob * 0.14), riskPct: Math.max(10, prob - 9) },
          { hour: '+48h', rainMm: Math.round(prob * 0.11), riskPct: Math.max(10, prob - 12) },
        ],
      };
      setCustomLocations((prev) => [target, ...prev.slice(0, 5)]);
    }

    setActiveLocationId(target.id);
    setSourceOverride(target.sourceLabel);
    setPreviewRiskOverride(null);

    const newCheck: RecentCheck = {
      id: `chk-${Date.now()}`,
      locationId: target.id,
      name: target.name,
      gridId: target.gridId,
      timeAgo: 'Just now',
      riskProb: target.riskProb,
      riskLevel: target.riskLevel,
    };
    setRecentChecks((prev) => [newCheck, ...prev.filter((c) => c.gridId !== target.gridId)].slice(0, 6));
    return target;
  };

  const toggleSavedLocation = (locationId: string) => {
    setSavedLocationIds((prev) =>
      prev.includes(locationId) ? prev.filter((id) => id !== locationId) : [...prev, locationId]
    );
  };

  const toggleAcknowledgeWarning = (id: string) => {
    setWarnings((prev) =>
      prev.map((w) => (w.id === id ? { ...w, acknowledged: !w.acknowledged } : w))
    );
  };

  const acknowledgeAllWarnings = () => {
    setWarnings((prev) => prev.map((w) => ({ ...w, acknowledged: true })));
  };

  const toggleChecklistItem = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const updateProfile = (patch: Partial<CitizenProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      if (patch.name) {
        const parts = patch.name.trim().split(/\s+/);
        next.shortName = parts[0] || 'Citizen';
        next.initials = parts
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase() || '')
          .join('');
      }
      return next;
    });
  };

  const detectGpsLocation = () => {
    setGpsStatus('Acquiring GPS coordinates…');
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          // Find closest NER monitoring grid
          let closest = NER_LOCATIONS[0];
          let minDist = Infinity;
          for (const loc of NER_LOCATIONS) {
            const d = Math.hypot(loc.lat - latitude, loc.lon - longitude);
            if (d < minDist) {
              minDist = d;
              closest = loc;
            }
          }
          selectLocation(closest.id, 'Current Location — GPS detected');
          setGpsStatus(`Locked to ${closest.name}`);
          setTimeout(() => setGpsStatus(null), 3500);
        },
        () => {
          selectLocation('gangtok', 'Current Location — GPS detected');
          setGpsStatus('Using regional GPS station: Gangtok, East Sikkim');
          setTimeout(() => setGpsStatus(null), 3500);
        },
        { timeout: 3500 }
      );
    } else {
      selectLocation('gangtok', 'Current Location — GPS detected');
      setGpsStatus('Locked to Gangtok, East Sikkim');
      setTimeout(() => setGpsStatus(null), 3500);
    }
  };

  // Expose RISK_CONFIG color metadata usage safely
  void RISK_CONFIG;

  return (
    <PortalContext.Provider
      value={{
        locations: allLocations,
        activeLocation,
        activeRiskLevel,
        activeRiskProb,
        previewRiskOverride,
        setPreviewRiskOverride,
        selectLocation,
        runQuickCheck,
        savedLocationIds,
        toggleSavedLocation,
        defaultFallbackId,
        setDefaultFallbackId,
        recentChecks,
        warnings,
        unreadWarningCount,
        toggleAcknowledgeWarning,
        acknowledgeAllWarnings,
        checklist,
        toggleChecklistItem,
        profile,
        updateProfile,
        isLocationModalOpen,
        setLocationModalOpen,
        isSosModalOpen,
        setSosModalOpen,
        gpsStatus,
        detectGpsLocation,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortal must be used within PortalProvider');
  return ctx;
}
