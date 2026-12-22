/** Track geometry and obstacle motion. Shared so the phone can draw the road without receiving frames for obstacles. */
export const LAP = 6000;
export const HALF = 150;

export type ObKind = "hurdle" | "gap" | "rock" | "mud" | "ice" | "pad" | "hammer";
export interface Obstacle { k: ObKind; s: number; len: number; lat: number; w: number; amp: number; om: number; ph: number }

/** Lateral centre of an obstacle at time t (seconds). */
export function obLat(o: Obstacle, t: number): number {
  return o.amp ? o.lat + o.amp * Math.sin(o.om * t + o.ph) : o.lat;
}

/** Closed circuits drawn on the 1600x900 stage. */
export const TRACKS: [number, number][][] = [
  [[230, 220], [620, 150], [800, 300], [1010, 150], [1390, 200], [1430, 460], [1150, 520], [1400, 740], [900, 770], [780, 560], [560, 770], [190, 730], [340, 480]],
  [[200, 460], [260, 180], [620, 190], [720, 430], [900, 440], [980, 180], [1360, 170], [1420, 480], [1300, 750], [980, 700], [800, 760], [560, 680], [300, 750]],
  [[190, 200], [800, 160], [1400, 200], [1400, 430], [860, 390], [820, 540], [1410, 580], [1380, 770], [780, 770], [210, 760], [200, 560], [560, 470], [210, 390]],
];
