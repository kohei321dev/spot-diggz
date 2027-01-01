export interface Position {
  lat: number;
  lng: number;
}

/** 距離の起点。label は「現在地」または確定した地名 */
export interface Origin extends Position {
  label: string;
}

/** 2点間の直線距離（km） */
export function distanceKm(a: Position, b: Position): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export const formatKm = (km: number) => `直線 約${km < 10 ? km.toFixed(1) : Math.round(km)}km`;
