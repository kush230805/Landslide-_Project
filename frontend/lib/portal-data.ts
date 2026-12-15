export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical';

export interface HourlyPoint {
  hour: string;
  rainMm: number;
  riskPct: number;
}

export interface MonitoringLocation {
  id: string;
  name: string;
  district: string;
  state:
    | 'Sikkim'
    | 'Mizoram'
    | 'Nagaland'
    | 'Meghalaya'
    | 'Assam'
    | 'Arunachal Pradesh'
    | 'Manipur'
    | 'Tripura';
  gridId: string;
  lat: number;
  lon: number;
  latLabel: string;
  lonLabel: string;
  sourceLabel: string;
  updatedAgo: string;
  riskLevel: RiskLevel;
  riskProb: number;
  rainfall24h: number;
  slopeAngle: number;
  slopeLabel: string;
  soilMoisture: string;
  lithology: string;
  elevationM: number;
  drainageDensity: string;
  landCover: string;
  nearestShelter: string;
  shelterDistanceKm: number;
  helpline: string;
  mapX: number; // 0-1000 SVG space
  mapY: number; // 0-720 SVG space
  forecast48h: HourlyPoint[];
}

export interface OfficialWarning {
  id: string;
  state: MonitoringLocation['state'];
  district: string;
  severity: 'Red Alert' | 'Orange Alert' | 'Yellow Watch' | 'Advisory';
  title: string;
  summary: string;
  authority: string;
  validUntil: string;
  issuedAt: string;
  shelterNote: string;
  acknowledged: boolean;
}

export interface RecentCheck {
  id: string;
  locationId: string;
  name: string;
  gridId: string;
  timeAgo: string;
  riskProb: number;
  riskLevel: RiskLevel;
}

export interface SafetyChecklistItem {
  id: string;
  phase: 'Before Monsoon' | 'During Heavy Rain' | 'After Landslide';
  title: string;
  detail: string;
  completed: boolean;
}

export const RISK_CONFIG: Record<
  RiskLevel,
  {
    bgClass: string;
    textClass: string;
    containerClass: string;
    onContainerClass: string;
    badgeLabel: string;
    shortLabel: string;
    heading: string;
    needleAngle: number;
    description: string;
    hex: string;
    containerHex: string;
  }
> = {
  low: {
    bgClass: 'bg-risk-low',
    textClass: 'text-on-risk-low',
    containerClass: 'bg-risk-low-container',
    onContainerClass: 'text-on-risk-low-container',
    badgeLabel: 'LOW RISK',
    shortLabel: 'Low',
    heading: 'Low Landslide Risk',
    needleAngle: -62,
    description:
      'Slope and rainfall conditions are currently stable in your area. Routine monitoring continues.',
    hex: '#15803D',
    containerHex: '#DCFCE7',
  },
  moderate: {
    bgClass: 'bg-risk-moderate',
    textClass: 'text-on-risk-moderate',
    containerClass: 'bg-risk-moderate-container',
    onContainerClass: 'text-on-risk-moderate-container',
    badgeLabel: 'MODERATE RISK',
    shortLabel: 'Mod',
    heading: 'Moderate Landslide Risk',
    needleAngle: -15,
    description:
      'Moderate rainfall has raised soil moisture. Stay cautious near steep embankments and drains.',
    hex: '#B45309',
    containerHex: '#FEF3C7',
  },
  high: {
    bgClass: 'bg-risk-high',
    textClass: 'text-on-risk-high',
    containerClass: 'bg-risk-high-container',
    onContainerClass: 'text-on-risk-high-container',
    badgeLabel: 'HIGH RISK',
    shortLabel: 'High',
    heading: 'High Landslide Risk',
    needleAngle: 48,
    description:
      'Heavy monsoon rainfall on steep slopes has elevated landslide risk in your area. Avoid hillside roads and watch for ground cracks.',
    hex: '#DC2626',
    containerHex: '#FEE2E2',
  },
  critical: {
    bgClass: 'bg-risk-critical',
    textClass: 'text-on-risk-critical',
    containerClass: 'bg-risk-critical-container',
    onContainerClass: 'text-on-risk-critical-container',
    badgeLabel: 'CRITICAL RISK',
    shortLabel: 'Crit',
    heading: 'Critical Landslide Risk',
    needleAngle: 76,
    description:
      'Immediate landslide danger on saturated slopes. Move away from steep hillsides and follow local evacuation orders.',
    hex: '#991B1B',
    containerHex: '#FECACA',
  },
};

export function getRiskLevelFromProb(prob: number): RiskLevel {
  if (prob >= 80) return 'critical';
  if (prob >= 60) return 'high';
  if (prob >= 35) return 'moderate';
  return 'low';
}

function buildForecast(baseProb: number, baseRain: number): HourlyPoint[] {
  const offsets = [0, 6, 12, 18, 24, 30, 36, 42, 48];
  const multipliers = [1.0, 1.08, 1.12, 1.05, 0.96, 0.88, 0.82, 0.78, 0.72];
  return offsets.map((h, i) => ({
    hour: h === 0 ? 'Now' : `+${h}h`,
    rainMm: Math.max(2, Math.round((baseRain / 6) * multipliers[i])),
    riskPct: Math.min(96, Math.max(8, Math.round(baseProb * multipliers[i]))),
  }));
}

export const NER_LOCATIONS: MonitoringLocation[] = [
  {
    id: 'gangtok',
    name: 'Gangtok, East Sikkim',
    district: 'East Sikkim',
    state: 'Sikkim',
    gridId: 'NER-SKM-142',
    lat: 27.3314,
    lon: 88.6138,
    latLabel: '27.3314° N',
    lonLabel: '88.6138° E',
    sourceLabel: 'Current Location — GPS detected',
    updatedAgo: 'Updated 14 mins ago (20:00 IST)',
    riskLevel: 'high',
    riskProb: 74,
    rainfall24h: 118,
    slopeAngle: 34,
    slopeLabel: '34° Steep',
    soilMoisture: 'Saturated',
    lithology: 'Daling Phyllite & Schist',
    elevationM: 1650,
    drainageDensity: 'High (3.4 km/km²)',
    landCover: 'Urban Terrace & Montane Forest',
    nearestShelter: 'Paljor Stadium Camp',
    shelterDistanceKm: 1.8,
    helpline: '1070 / 112',
    mapX: 165,
    mapY: 225,
    forecast48h: buildForecast(74, 118),
  },
  {
    id: 'tadong',
    name: 'Tadong, Gangtok',
    district: 'East Sikkim',
    state: 'Sikkim',
    gridId: 'NER-SKM-143',
    lat: 27.3168,
    lon: 88.6001,
    latLabel: '27.3168° N',
    lonLabel: '88.6001° E',
    sourceLabel: 'Saved Profile Location — Used as fallback',
    updatedAgo: 'Updated 14 mins ago (20:00 IST)',
    riskLevel: 'high',
    riskProb: 74,
    rainfall24h: 114,
    slopeAngle: 32,
    slopeLabel: '32° Steep',
    soilMoisture: 'Saturated',
    lithology: 'Weathered Quartzite-Phyllite',
    elevationM: 1410,
    drainageDensity: 'High (3.1 km/km²)',
    landCover: 'Residential Slope & Bamboo',
    nearestShelter: 'Tadong Govt College Hall',
    shelterDistanceKm: 1.1,
    helpline: '1070 / 112',
    mapX: 162,
    mapY: 252,
    forecast48h: buildForecast(74, 114),
  },
  {
    id: 'mangan',
    name: 'Mangan, North Sikkim',
    district: 'Mangan',
    state: 'Sikkim',
    gridId: 'NER-SKM-098',
    lat: 27.5097,
    lon: 88.5222,
    latLabel: '27.5097° N',
    lonLabel: '88.5222° E',
    sourceLabel: 'District Station — Teesta Basin',
    updatedAgo: 'Updated 8 mins ago (20:06 IST)',
    riskLevel: 'critical',
    riskProb: 91,
    rainfall24h: 168,
    slopeAngle: 41,
    slopeLabel: '41° Very Steep',
    soilMoisture: 'Oversaturated',
    lithology: 'Fractured Gneiss & Colluvium',
    elevationM: 1320,
    drainageDensity: 'Very High (4.1 km/km²)',
    landCover: 'Steep Gorge Forest',
    nearestShelter: 'Mangan District School Shelter',
    shelterDistanceKm: 0.9,
    helpline: '1070 / 03592-234500',
    mapX: 158,
    mapY: 185,
    forecast48h: buildForecast(91, 168),
  },
  {
    id: 'shillong',
    name: 'Shillong, Meghalaya',
    district: 'East Khasi Hills',
    state: 'Meghalaya',
    gridId: 'NER-MEG-031',
    lat: 25.5788,
    lon: 91.8933,
    latLabel: '25.5788° N',
    lonLabel: '91.8933° E',
    sourceLabel: 'Saved Location — East Khasi Hills',
    updatedAgo: 'Updated 20 mins ago (19:54 IST)',
    riskLevel: 'low',
    riskProb: 18,
    rainfall24h: 28,
    slopeAngle: 16,
    slopeLabel: '16° Gentle',
    soilMoisture: 'Normal',
    lithology: 'Shillong Group Quartzite',
    elevationM: 1496,
    drainageDensity: 'Moderate (1.9 km/km²)',
    landCover: 'Pine Woodland & Urban',
    nearestShelter: 'Polo Ground Relief Centre',
    shelterDistanceKm: 2.3,
    helpline: '1070 / 1077',
    mapX: 430,
    mapY: 380,
    forecast48h: buildForecast(18, 28),
  },
  {
    id: 'sohra',
    name: 'Sohra (Cherrapunji), Meghalaya',
    district: 'East Khasi Hills',
    state: 'Meghalaya',
    gridId: 'NER-MEG-044',
    lat: 25.2702,
    lon: 91.7323,
    latLabel: '25.2702° N',
    lonLabel: '91.7323° E',
    sourceLabel: 'Regional Grid — Southern Escarpment',
    updatedAgo: 'Updated 11 mins ago (20:03 IST)',
    riskLevel: 'high',
    riskProb: 82,
    rainfall24h: 212,
    slopeAngle: 37,
    slopeLabel: '37° Steep',
    soilMoisture: 'Saturated',
    lithology: 'Sylhet Limestone & Sandstone',
    elevationM: 1484,
    drainageDensity: 'Very High (4.3 km/km²)',
    landCover: 'Escarpment Grassland',
    nearestShelter: 'Sohra Community Hall',
    shelterDistanceKm: 1.4,
    helpline: '1070 / 1077',
    mapX: 412,
    mapY: 422,
    forecast48h: buildForecast(82, 212),
  },
  {
    id: 'aizawl',
    name: 'Aizawl, Mizoram',
    district: 'Aizawl',
    state: 'Mizoram',
    gridId: 'NER-MIZ-084',
    lat: 23.7271,
    lon: 92.7176,
    latLabel: '23.7271° N',
    lonLabel: '92.7176° E',
    sourceLabel: 'Quick Check Target',
    updatedAgo: 'Updated 18 mins ago (19:56 IST)',
    riskLevel: 'moderate',
    riskProb: 54,
    rainfall24h: 76,
    slopeAngle: 29,
    slopeLabel: '29° Moderate',
    soilMoisture: 'Elevated',
    lithology: 'Bhuban Sandstone & Shale',
    elevationM: 1132,
    drainageDensity: 'High (2.9 km/km²)',
    landCover: 'Ridge Urban Settlement',
    nearestShelter: 'Lammual Ground Relief Camp',
    shelterDistanceKm: 1.6,
    helpline: '1070 / 0389-2342520',
    mapX: 528,
    mapY: 575,
    forecast48h: buildForecast(54, 76),
  },
  {
    id: 'kohima',
    name: 'Kohima, Nagaland',
    district: 'Kohima',
    state: 'Nagaland',
    gridId: 'NER-NAG-052',
    lat: 25.6751,
    lon: 94.1086,
    latLabel: '25.6751° N',
    lonLabel: '94.1086° E',
    sourceLabel: 'NH-29 Monitoring Corridor',
    updatedAgo: 'Updated 25 mins ago (19:49 IST)',
    riskLevel: 'high',
    riskProb: 69,
    rainfall24h: 98,
    slopeAngle: 33,
    slopeLabel: '33° Steep',
    soilMoisture: 'Saturated',
    lithology: 'Disang Crumpled Shale',
    elevationM: 1444,
    drainageDensity: 'High (3.0 km/km²)',
    landCover: 'Hillside Settlement & Scrub',
    nearestShelter: 'IG Stadium Kohima Shelter',
    shelterDistanceKm: 2.1,
    helpline: '1070 / 0370-2291122',
    mapX: 665,
    mapY: 365,
    forecast48h: buildForecast(69, 98),
  },
  {
    id: 'guwahati',
    name: 'Guwahati, Assam',
    district: 'Kamrup Metro',
    state: 'Assam',
    gridId: 'NER-AS-104',
    lat: 26.1445,
    lon: 91.7362,
    latLabel: '26.1445° N',
    lonLabel: '91.7362° E',
    sourceLabel: 'Brahmaputra Valley Station',
    updatedAgo: 'Updated 12 mins ago (20:02 IST)',
    riskLevel: 'low',
    riskProb: 22,
    rainfall24h: 34,
    slopeAngle: 14,
    slopeLabel: '14° Gentle',
    soilMoisture: 'Moist',
    lithology: 'Alluvium & Precambrian Granite',
    elevationM: 55,
    drainageDensity: 'Moderate (1.8 km/km²)',
    landCover: 'Urban Foothills',
    nearestShelter: 'Nehru Stadium Relief Hall',
    shelterDistanceKm: 2.8,
    helpline: '1070 / 1079',
    mapX: 432,
    mapY: 312,
    forecast48h: buildForecast(22, 34),
  },
  {
    id: 'haflong',
    name: 'Haflong, Assam',
    district: 'Dima Hasao',
    state: 'Assam',
    gridId: 'NER-AS-168',
    lat: 25.1661,
    lon: 93.0175,
    latLabel: '25.1661° N',
    lonLabel: '93.0175° E',
    sourceLabel: 'Hill Rail & Road Corridor',
    updatedAgo: 'Updated 16 mins ago (19:58 IST)',
    riskLevel: 'high',
    riskProb: 78,
    rainfall24h: 132,
    slopeAngle: 35,
    slopeLabel: '35° Steep',
    soilMoisture: 'Saturated',
    lithology: 'Barail Sandstone & Shale',
    elevationM: 680,
    drainageDensity: 'High (3.6 km/km²)',
    landCover: 'Dense Hill Forest',
    nearestShelter: 'NL Daulagupu Sports Complex',
    shelterDistanceKm: 1.5,
    helpline: '1070 / 1079',
    mapX: 556,
    mapY: 416,
    forecast48h: buildForecast(78, 132),
  },
  {
    id: 'itanagar',
    name: 'Itanagar, Arunachal Pradesh',
    district: 'Papum Pare',
    state: 'Arunachal Pradesh',
    gridId: 'NER-AR-021',
    lat: 27.0844,
    lon: 93.6053,
    latLabel: '27.0844° N',
    lonLabel: '93.6053° E',
    sourceLabel: 'NH-415 Foothill Corridor',
    updatedAgo: 'Updated 19 mins ago (19:55 IST)',
    riskLevel: 'high',
    riskProb: 72,
    rainfall24h: 108,
    slopeAngle: 31,
    slopeLabel: '31° Steep',
    soilMoisture: 'Saturated',
    lithology: 'Siwalik Soft Sandstone',
    elevationM: 440,
    drainageDensity: 'High (3.2 km/km²)',
    landCover: 'Subtropical Forest & Cuttings',
    nearestShelter: 'IG Park Relief Pavilion',
    shelterDistanceKm: 1.7,
    helpline: '1070 / 1077',
    mapX: 620,
    mapY: 222,
    forecast48h: buildForecast(72, 108),
  },
  {
    id: 'tamenglong',
    name: 'Tamenglong, Manipur',
    district: 'Tamenglong',
    state: 'Manipur',
    gridId: 'NER-MAN-049',
    lat: 24.9881,
    lon: 93.5015,
    latLabel: '24.9881° N',
    lonLabel: '93.5015° E',
    sourceLabel: 'NH-37 Western Ridge',
    updatedAgo: 'Updated 22 mins ago (19:52 IST)',
    riskLevel: 'high',
    riskProb: 76,
    rainfall24h: 121,
    slopeAngle: 34,
    slopeLabel: '34° Steep',
    soilMoisture: 'Saturated',
    lithology: 'Disang Shale & Siltstone',
    elevationM: 1260,
    drainageDensity: 'High (3.3 km/km²)',
    landCover: 'Mixed Bamboo & Ridge Forest',
    nearestShelter: 'Tamenglong Indoor Stadium',
    shelterDistanceKm: 1.3,
    helpline: '1070 / 0385-2443441',
    mapX: 618,
    mapY: 442,
    forecast48h: buildForecast(76, 121),
  },
  {
    id: 'agartala',
    name: 'Agartala, Tripura',
    district: 'West Tripura',
    state: 'Tripura',
    gridId: 'NER-TRP-019',
    lat: 23.8315,
    lon: 91.2868,
    latLabel: '23.8315° N',
    lonLabel: '91.2868° E',
    sourceLabel: 'Western Plains Station',
    updatedAgo: 'Updated 15 mins ago (19:59 IST)',
    riskLevel: 'low',
    riskProb: 15,
    rainfall24h: 22,
    slopeAngle: 8,
    slopeLabel: '8° Flat',
    soilMoisture: 'Normal',
    lithology: 'Dupitila Sandy Clay',
    elevationM: 13,
    drainageDensity: 'Low (1.2 km/km²)',
    landCover: 'Urban & Agricultural',
    nearestShelter: 'Umakanta Academy Shelter',
    shelterDistanceKm: 1.9,
    helpline: '1070 / 1077',
    mapX: 382,
    mapY: 565,
    forecast48h: buildForecast(15, 22),
  },
];

export const INITIAL_WARNINGS: OfficialWarning[] = [
  {
    id: 'warn-ssdma-east',
    state: 'Sikkim',
    district: 'East Sikkim & Gangtok',
    severity: 'Orange Alert',
    title: 'Heavy Rainfall & Slope Instability Advisory — East Sikkim',
    summary:
      'Continuous heavy rainfall is forecast over the next 18 hours across East Sikkim and Gangtok Municipal Area. Citizens living near NH-10, steep road cuttings, and hill drains are advised to stay vigilant and move to designated relief shelters if ground cracks or unusual water seepage appear.',
    authority: 'Sikkim State Disaster Management Authority (SSDMA)',
    validUntil: 'Tomorrow, 14:00 IST',
    issuedAt: 'Today, 18:30 IST',
    shelterNote: 'Paljor Stadium & Tadong Govt College Relief Camps on standby.',
    acknowledged: false,
  },
  {
    id: 'warn-ssdma-north',
    state: 'Sikkim',
    district: 'Mangan & Chungthang',
    severity: 'Red Alert',
    title: 'Extreme Slope Saturation & Night Travel Suspension — North Sikkim',
    summary:
      'Cumulative 48-hour rainfall has exceeded 210 mm across the Teesta upper catchment. Non-essential movement along Dikchu–Mangan and Chungthang corridors is restricted until daytime geotechnical inspection.',
    authority: 'Sikkim State Disaster Management Authority (SSDMA)',
    validUntil: 'Tomorrow, 18:00 IST',
    issuedAt: 'Today, 17:15 IST',
    shelterNote: 'Mangan District School & Ringhim Community Centre active.',
    acknowledged: false,
  },
  {
    id: 'warn-asdma-dimahasao',
    state: 'Assam',
    district: 'Dima Hasao (Haflong)',
    severity: 'Orange Alert',
    title: 'Cut-Slope & Rail Corridor Vigilance — Dima Hasao Hills',
    summary:
      'Sustained monsoon showers over Barail range slopes have triggered localized debris flow risk along hill highways and Jatinga–Haflong approaches.',
    authority: 'Assam State Disaster Management Authority (ASDMA)',
    validUntil: 'Tomorrow, 12:00 IST',
    issuedAt: 'Today, 16:40 IST',
    shelterNote: 'NL Daulagupu Sports Complex open for precautionary check-in.',
    acknowledged: true,
  },
  {
    id: 'warn-nsdma-kohima',
    state: 'Nagaland',
    district: 'Kohima & NH-29 Corridor',
    severity: 'Yellow Watch',
    title: 'Landslide Watch Along NH-29 & Chumoukedima–Kohima Stretch',
    summary:
      'Intermittent heavy rain bands are expected overnight. Commuters should check district traffic advisories before dusk and avoid parking beneath unretained cut slopes.',
    authority: 'Nagaland State Disaster Management Authority (NSDMA)',
    validUntil: 'Tomorrow, 10:00 IST',
    issuedAt: 'Today, 15:20 IST',
    shelterNote: 'IG Stadium Kohima designated as municipal staging point.',
    acknowledged: true,
  },
  {
    id: 'warn-msdma-aizawl',
    state: 'Mizoram',
    district: 'Aizawl & Serchhip',
    severity: 'Yellow Watch',
    title: 'Drainage Blockage & Retaining Wall Monitoring — Aizawl Ridge',
    summary:
      'Residents on steep sandstone slopes are advised to inspect hillside stormwater channels and clear leaf/silt blockages before midnight rain cells arrive.',
    authority: 'Mizoram State Disaster Management Authority',
    validUntil: 'Tomorrow, 09:00 IST',
    issuedAt: 'Today, 14:50 IST',
    shelterNote: 'Lammual Ground Relief Camp prepared for rapid activation.',
    acknowledged: true,
  },
];

export const INITIAL_RECENT_CHECKS: RecentCheck[] = [
  {
    id: 'chk-1',
    locationId: 'aizawl',
    name: 'Aizawl, Mizoram',
    gridId: 'NER-MIZ-084',
    timeAgo: '2 hrs ago',
    riskProb: 54,
    riskLevel: 'moderate',
  },
  {
    id: 'chk-2',
    locationId: 'kohima',
    name: 'Kohima, Nagaland',
    gridId: 'NER-NAG-052',
    timeAgo: '5 hrs ago',
    riskProb: 69,
    riskLevel: 'high',
  },
  {
    id: 'chk-3',
    locationId: 'guwahati',
    name: 'Guwahati, Assam',
    gridId: 'NER-AS-104',
    timeAgo: 'Yesterday',
    riskProb: 22,
    riskLevel: 'low',
  },
];

export const INITIAL_SAFETY_CHECKLIST: SafetyChecklistItem[] = [
  {
    id: 'safe-1',
    phase: 'Before Monsoon',
    title: 'Inspect retaining walls and hillside drains',
    detail: 'Ensure weep holes and concrete stormwater channels around your house are free of silt and debris.',
    completed: true,
  },
  {
    id: 'safe-2',
    phase: 'Before Monsoon',
    title: 'Pack a 72-hour household emergency kit',
    detail: 'Include torch, spare batteries, Aadhaar/ID copies in waterproof sleeves, whistle, medicines, and dry rations.',
    completed: false,
  },
  {
    id: 'safe-3',
    phase: 'Before Monsoon',
    title: 'Save your nearest State Relief Shelter route',
    detail: 'Walk the route in daylight away from steep cut-slopes and narrow stream crossings.',
    completed: true,
  },
  {
    id: 'safe-4',
    phase: 'During Heavy Rain',
    title: 'Monitor walls, floors, and paved lanes for fresh cracks',
    detail: 'Widening fissures, sticking doors, or bulging retaining walls indicate active ground creep.',
    completed: false,
  },
  {
    id: 'safe-5',
    phase: 'During Heavy Rain',
    title: 'Watch hillside springs and stream clarity',
    detail: 'Sudden muddy discharge or an abrupt drop in spring flow often precedes debris movement upslope.',
    completed: false,
  },
  {
    id: 'safe-6',
    phase: 'During Heavy Rain',
    title: 'Evacuate immediately if rumbling sounds occur',
    detail: 'Move perpendicular to the slide path toward higher ground or designated relief camps; do not stop for belongings.',
    completed: false,
  },
  {
    id: 'safe-7',
    phase: 'After Landslide',
    title: 'Stay clear of slide edges for 48 hours',
    detail: 'Secondary failures are common on newly exposed scarps during ongoing monsoon showers.',
    completed: false,
  },
  {
    id: 'safe-8',
    phase: 'After Landslide',
    title: 'Report damaged power lines and blocked culverts',
    detail: 'Call 1070 / 112 to alert local SDMA engineers before re-entering buildings.',
    completed: false,
  },
];

export const STATE_HELPLINES: Array<{
  state: MonitoringLocation['state'];
  authority: string;
  controlRoom: string;
  emergency: string;
  primaryShelter: string;
}> = [
  {
    state: 'Sikkim',
    authority: 'SSDMA (Gangtok)',
    controlRoom: '03592-202675 / 1070',
    emergency: '112',
    primaryShelter: 'Paljor Stadium Camp, Gangtok',
  },
  {
    state: 'Assam',
    authority: 'ASDMA (Guwahati)',
    controlRoom: '0361-2237219 / 1079',
    emergency: '1070 / 112',
    primaryShelter: 'Nehru Stadium & District Camps',
  },
  {
    state: 'Meghalaya',
    authority: 'MSDMA (Shillong)',
    controlRoom: '0364-2502098 / 1077',
    emergency: '1070 / 112',
    primaryShelter: 'Polo Ground Relief Centre',
  },
  {
    state: 'Mizoram',
    authority: 'Mizoram SDMA (Aizawl)',
    controlRoom: '0389-2342520 / 1070',
    emergency: '112',
    primaryShelter: 'Lammual Ground Relief Camp',
  },
  {
    state: 'Nagaland',
    authority: 'NSDMA (Kohima)',
    controlRoom: '0370-2291122 / 1070',
    emergency: '112',
    primaryShelter: 'IG Stadium Kohima Shelter',
  },
  {
    state: 'Arunachal Pradesh',
    authority: 'APSDMA (Itanagar)',
    controlRoom: '0360-2212423 / 1077',
    emergency: '1070 / 112',
    primaryShelter: 'IG Park Relief Pavilion',
  },
  {
    state: 'Manipur',
    authority: 'Manipur SDMA (Imphal)',
    controlRoom: '0385-2443441 / 1070',
    emergency: '112',
    primaryShelter: 'Khuman Lampak Staging Hall',
  },
  {
    state: 'Tripura',
    authority: 'TSDMA (Agartala)',
    controlRoom: '0381-2416045 / 1077',
    emergency: '1070 / 112',
    primaryShelter: 'Umakanta Academy Shelter',
  },
];
