export type PavementQuality = 'smooth_asphalt' | 'fair_tarmac' | 'rough_cobble';
export type TrafficLevel = 'light' | 'moderate' | 'heavy';

export interface RouteNode {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface RoadSegment {
  id: string;
  from: string;
  to: string;
  roadName: string;
  distanceKm: number;
  baseMinutes: number;
  pavementQuality: PavementQuality;
  trafficLevel: TrafficLevel;
  hasConstruction: boolean;
  constructionNote?: string;
  kerbDropOffFriendly: boolean;
}

export interface RoutingPreferences {
  prioritizeSmoothPavement: boolean;
  avoidConstruction: boolean;
  avoidHeavyTraffic: boolean;
}

export interface CalculatedRouteResult {
  fromNode: RouteNode;
  toNode: RouteNode;
  accessiblePathNodes: string[];
  accessibleSegments: RoadSegment[];
  standardSegments: RoadSegment[];
  totalDistanceKm: number;
  totalMinutes: number;
  standardDistanceKm: number;
  standardMinutes: number;
  smoothPavementPct: number;
  avoidedHazards: string[];
}

export const NAIROBI_NODES: RouteNode[] = [
  { id: 'karen', label: 'Karen', x: 70, y: 205 },
  { id: 'lavington', label: 'Lavington', x: 145, y: 115 },
  { id: 'kilimani', label: 'Kilimani', x: 235, y: 160 },
  { id: 'kileleshwa', label: 'Kileleshwa', x: 255, y: 95 },
  { id: 'westlands', label: 'Westlands', x: 245, y: 40 },
  { id: 'arboretum', label: 'State House / Arboretum', x: 360, y: 95 },
  { id: 'upper_hill', label: 'Upper Hill', x: 405, y: 175 },
  { id: 'parklands', label: 'Parklands', x: 415, y: 42 },
  { id: 'cbd', label: 'Nairobi CBD', x: 525, y: 115 },
];

export const NAIROBI_ROAD_SEGMENTS: RoadSegment[] = [
  {
    id: 'seg-karen-kilimani',
    from: 'karen',
    to: 'kilimani',
    roadName: 'Ngong Rd (Southern Dual Carriageway)',
    distanceKm: 8.6,
    baseMinutes: 20,
    pavementQuality: 'fair_tarmac',
    trafficLevel: 'heavy',
    hasConstruction: true,
    constructionNote: 'Storm-drain trenching near Prestige Plaza bottleneck',
    kerbDropOffFriendly: false,
  },
  {
    id: 'seg-karen-lav',
    from: 'karen',
    to: 'lavington',
    roadName: 'Ngong Rd → James Gichuru Rd',
    distanceKm: 9.2,
    baseMinutes: 17,
    pavementQuality: 'smooth_asphalt',
    trafficLevel: 'moderate',
    hasConstruction: false,
    kerbDropOffFriendly: true,
  },
  {
    id: 'seg-lav-kilimani',
    from: 'lavington',
    to: 'kilimani',
    roadName: 'Gitanga Rd → Argwings Kodhek Rd',
    distanceKm: 3.4,
    baseMinutes: 9,
    pavementQuality: 'smooth_asphalt',
    trafficLevel: 'light',
    hasConstruction: false,
    kerbDropOffFriendly: true,
  },
  {
    id: 'seg-lav-kile',
    from: 'lavington',
    to: 'kileleshwa',
    roadName: 'Othaya Rd → Mandera Rd',
    distanceKm: 3.1,
    baseMinutes: 8,
    pavementQuality: 'smooth_asphalt',
    trafficLevel: 'light',
    hasConstruction: false,
    kerbDropOffFriendly: true,
  },
  {
    id: 'seg-kilimani-kile',
    from: 'kilimani',
    to: 'kileleshwa',
    roadName: 'Ring Rd Kilimani',
    distanceKm: 2.5,
    baseMinutes: 7,
    pavementQuality: 'fair_tarmac',
    trafficLevel: 'moderate',
    hasConstruction: false,
    kerbDropOffFriendly: true,
  },
  {
    id: 'seg-kilimani-uhill-direct',
    from: 'kilimani',
    to: 'upper_hill',
    roadName: 'Ngong Rd / Kenyatta Ave Roundabout',
    distanceKm: 4.1,
    baseMinutes: 16,
    pavementQuality: 'rough_cobble',
    trafficLevel: 'heavy',
    hasConstruction: true,
    constructionNote: 'BRT utility trench & raised temporary speed bumps',
    kerbDropOffFriendly: false,
  },
  {
    id: 'seg-kilimani-arboretum',
    from: 'kilimani',
    to: 'arboretum',
    roadName: 'Dennis Pritt Rd → State House Rd',
    distanceKm: 3.2,
    baseMinutes: 7,
    pavementQuality: 'smooth_asphalt',
    trafficLevel: 'light',
    hasConstruction: false,
    kerbDropOffFriendly: true,
  },
  {
    id: 'seg-arboretum-uhill',
    from: 'arboretum',
    to: 'upper_hill',
    roadName: 'Nyerere Rd → Ralph Bunche Rd',
    distanceKm: 2.4,
    baseMinutes: 6,
    pavementQuality: 'smooth_asphalt',
    trafficLevel: 'light',
    hasConstruction: false,
    kerbDropOffFriendly: true,
  },
  {
    id: 'seg-kile-westlands',
    from: 'kileleshwa',
    to: 'westlands',
    roadName: 'Mandera Rd → Westlands Rd',
    distanceKm: 2.9,
    baseMinutes: 8,
    pavementQuality: 'smooth_asphalt',
    trafficLevel: 'light',
    hasConstruction: false,
    kerbDropOffFriendly: true,
  },
  {
    id: 'seg-kile-arboretum',
    from: 'kileleshwa',
    to: 'arboretum',
    roadName: 'Arboretum Dr',
    distanceKm: 2.6,
    baseMinutes: 6,
    pavementQuality: 'smooth_asphalt',
    trafficLevel: 'light',
    hasConstruction: false,
    kerbDropOffFriendly: true,
  },
  {
    id: 'seg-westlands-parklands-direct',
    from: 'westlands',
    to: 'parklands',
    roadName: 'Waiyaki Way / Museum Hill Overpass',
    distanceKm: 3.5,
    baseMinutes: 14,
    pavementQuality: 'fair_tarmac',
    trafficLevel: 'heavy',
    hasConstruction: true,
    constructionNote: 'Waiyaki Way water main repair & kerb narrowing',
    kerbDropOffFriendly: false,
  },
  {
    id: 'seg-westlands-arboretum',
    from: 'westlands',
    to: 'arboretum',
    roadName: 'Riverside Dr → Arboretum Link',
    distanceKm: 3.8,
    baseMinutes: 9,
    pavementQuality: 'smooth_asphalt',
    trafficLevel: 'light',
    hasConstruction: false,
    kerbDropOffFriendly: true,
  },
  {
    id: 'seg-arboretum-parklands',
    from: 'arboretum',
    to: 'parklands',
    roadName: 'Forest Rd → 3rd Parklands Ave',
    distanceKm: 2.8,
    baseMinutes: 7,
    pavementQuality: 'smooth_asphalt',
    trafficLevel: 'light',
    hasConstruction: false,
    kerbDropOffFriendly: true,
  },
  {
    id: 'seg-arboretum-cbd',
    from: 'arboretum',
    to: 'cbd',
    roadName: 'Uhuru Hwy / Kenyatta Ave',
    distanceKm: 2.9,
    baseMinutes: 13,
    pavementQuality: 'fair_tarmac',
    trafficLevel: 'heavy',
    hasConstruction: true,
    constructionNote: 'Uhuru Hwy drainage culvert works',
    kerbDropOffFriendly: false,
  },
  {
    id: 'seg-parklands-cbd',
    from: 'parklands',
    to: 'cbd',
    roadName: 'Limuru Rd → Kipande Rd → Kenyatta Ave',
    distanceKm: 3.3,
    baseMinutes: 9,
    pavementQuality: 'smooth_asphalt',
    trafficLevel: 'moderate',
    hasConstruction: false,
    kerbDropOffFriendly: true,
  },
  {
    id: 'seg-uhill-cbd',
    from: 'upper_hill',
    to: 'cbd',
    roadName: 'Hospital Rd → Haile Selassie Ave',
    distanceKm: 2.3,
    baseMinutes: 8,
    pavementQuality: 'smooth_asphalt',
    trafficLevel: 'moderate',
    hasConstruction: false,
    kerbDropOffFriendly: true,
  },
];

export function mapLocationToNodeId(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes('nairobi hospital') || lower.includes('upper hill') || lower.includes('kenyatta national')) {
    return 'upper_hill';
  }
  if (lower.includes('aga khan') || lower.includes('parklands') || lower.includes('karura')) {
    return 'parklands';
  }
  if (lower.includes('sarit') || lower.includes('westlands') || lower.includes('waiyaki')) {
    return 'westlands';
  }
  if (lower.includes('kileleshwa') || lower.includes('mandera')) {
    return 'kileleshwa';
  }
  if (lower.includes('karen')) {
    return 'karen';
  }
  if (lower.includes('lavington') || lower.includes('gichuru')) {
    return 'lavington';
  }
  if (lower.includes('i&m') || lower.includes('cbd') || lower.includes('kenyatta ave')) {
    return 'cbd';
  }
  return 'kilimani';
}

function getSegmentWeight(seg: RoadSegment, prefs: RoutingPreferences): number {
  let weight = seg.baseMinutes;
  if (prefs.prioritizeSmoothPavement) {
    if (seg.pavementQuality === 'rough_cobble') weight += 35;
    else if (seg.pavementQuality === 'fair_tarmac') weight += 9;
  }
  if (prefs.avoidConstruction && seg.hasConstruction) {
    weight += 45;
  }
  if (prefs.avoidHeavyTraffic) {
    if (seg.trafficLevel === 'heavy') weight += 18;
    else if (seg.trafficLevel === 'moderate') weight += 4;
  }
  return weight;
}

function runShortestPath(
  startId: string,
  endId: string,
  weightFn: (seg: RoadSegment) => number
): { nodeIds: string[]; segments: RoadSegment[] } {
  if (startId === endId) {
    return { nodeIds: [startId], segments: [] };
  }

  const dist: Record<string, number> = {};
  const prevNode: Record<string, string | null> = {};
  const prevSeg: Record<string, RoadSegment | null> = {};
  const unvisited = new Set<string>(NAIROBI_NODES.map((n) => n.id));

  for (const n of NAIROBI_NODES) {
    dist[n.id] = Infinity;
    prevNode[n.id] = null;
    prevSeg[n.id] = null;
  }
  dist[startId] = 0;

  while (unvisited.size > 0) {
    let current: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      if (dist[id] < best) {
        best = dist[id];
        current = id;
      }
    }
    if (!current || current === endId || best === Infinity) break;
    unvisited.delete(current);

    for (const seg of NAIROBI_ROAD_SEGMENTS) {
      let neighbor: string | null = null;
      if (seg.from === current) neighbor = seg.to;
      else if (seg.to === current) neighbor = seg.from;

      if (!neighbor || !unvisited.has(neighbor)) continue;

      const alt = dist[current] + weightFn(seg);
      if (alt < dist[neighbor]) {
        dist[neighbor] = alt;
        prevNode[neighbor] = current;
        prevSeg[neighbor] = seg;
      }
    }
  }

  const nodeIds: string[] = [];
  const segments: RoadSegment[] = [];
  let step: string | null = endId;

  while (step) {
    nodeIds.unshift(step);
    const s = prevSeg[step];
    if (s) segments.unshift(s);
    step = prevNode[step];
  }

  return { nodeIds, segments };
}

export function calculateAccessibleRoute(
  pickupLabel: string,
  destinationLabel: string,
  prefs: RoutingPreferences
): CalculatedRouteResult {
  const startId = mapLocationToNodeId(pickupLabel);
  const endId = mapLocationToNodeId(destinationLabel);

  const fromNode = NAIROBI_NODES.find((n) => n.id === startId) ?? NAIROBI_NODES[2];
  const toNode = NAIROBI_NODES.find((n) => n.id === endId) ?? NAIROBI_NODES[6];

  const accessible = runShortestPath(startId, endId, (seg) =>
    getSegmentWeight(seg, prefs)
  );
  const standard = runShortestPath(startId, endId, (seg) => seg.distanceKm);

  const totalDistanceKm = Number(
    accessible.segments.reduce((sum, s) => sum + s.distanceKm, 0).toFixed(1)
  );
  const totalMinutes = accessible.segments.reduce((sum, s) => sum + s.baseMinutes, 0);

  const standardDistanceKm = Number(
    standard.segments.reduce((sum, s) => sum + s.distanceKm, 0).toFixed(1)
  );
  const standardMinutes = standard.segments.reduce((sum, s) => sum + s.baseMinutes, 0);

  const smoothCount = accessible.segments.filter(
    (s) => s.pavementQuality === 'smooth_asphalt'
  ).length;
  const smoothPavementPct =
    accessible.segments.length > 0
      ? Math.round((smoothCount / accessible.segments.length) * 100)
      : 100;

  const accessibleIds = new Set(accessible.segments.map((s) => s.id));
  const avoidedHazards = standard.segments
    .filter((s) => !accessibleIds.has(s.id) && (s.hasConstruction || s.trafficLevel === 'heavy' || s.pavementQuality === 'rough_cobble'))
    .map((s) =>
      s.constructionNote
        ? `${s.roadName} (${s.constructionNote})`
        : `${s.roadName} (${s.trafficLevel} traffic)`
    );

  return {
    fromNode,
    toNode,
    accessiblePathNodes: accessible.nodeIds,
    accessibleSegments: accessible.segments,
    standardSegments: standard.segments,
    totalDistanceKm,
    totalMinutes,
    standardDistanceKm,
    standardMinutes,
    smoothPavementPct,
    avoidedHazards,
  };
}
