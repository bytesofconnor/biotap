import type { LngLat } from "./types";

export type GroupPeerRound = {
  tap: LngLat;
  distanceKm: number;
} | null;

export type GroupPeerRun = {
  id: string;
  displayName: string;
  rounds: GroupPeerRound[];
};

export type GroupPeerPin = {
  id: string;
  displayName: string;
  initials: string;
  tap: LngLat;
  distanceKm: number;
  roundIndex: number;
};

export function initialsForName(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return (parts[0] ?? "?").slice(0, 2).toUpperCase();
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
}

export function visibleGroupPins(options: {
  revealed: boolean;
  roundIndex: number;
  peers: GroupPeerRun[];
}): GroupPeerPin[] {
  if (!options.revealed) return [];
  return options.peers.flatMap((peer) => {
    const round = peer.rounds[options.roundIndex];
    if (!round) return [];
    return [
      {
        id: peer.id,
        displayName: peer.displayName,
        initials: initialsForName(peer.displayName),
        tap: round.tap,
        distanceKm: round.distanceKm,
        roundIndex: options.roundIndex,
      },
    ];
  });
}

export function spreadOverlappingPins(pins: GroupPeerPin[]): GroupPeerPin[] {
  const seen = new Map<string, number>();
  return pins.map((pin) => {
    const key = `${pin.tap.lng.toFixed(3)},${pin.tap.lat.toFixed(3)}`;
    const count = seen.get(key) ?? 0;
    seen.set(key, count + 1);
    if (count === 0) return pin;
    const angle = (count * 2.2) % (Math.PI * 2);
    const radius = 0.55 * count;
    return {
      ...pin,
      tap: {
        lng: pin.tap.lng + Math.cos(angle) * radius,
        lat: pin.tap.lat + Math.sin(angle) * radius,
      },
    };
  });
}

export function sampleGroupPeerRuns(centroid: LngLat, roundCount = 5): GroupPeerRun[] {
  const offsets = [
    { lng: 4.2, lat: -2.4, distanceKm: 380 },
    { lng: -3.6, lat: 2.8, distanceKm: 510 },
    { lng: 1.8, lat: 3.5, distanceKm: 240 },
  ];
  const names = ["Mira Chen", "Owen Hale", "Priya Shah"];
  return names.map((displayName, peerIndex) => ({
    id: `sample-peer-${peerIndex + 1}`,
    displayName,
    rounds: Array.from({ length: roundCount }, (_, roundIndex) => {
      const offset = offsets[peerIndex] ?? offsets[0]!;
      return {
        tap: {
          lng: centroid.lng + offset.lng + roundIndex * 0.4,
          lat: centroid.lat + offset.lat - roundIndex * 0.3,
        },
        distanceKm: offset.distanceKm + roundIndex * 35,
      };
    }),
  }));
}
