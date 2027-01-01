import generated from "./facilities.generated.json";

export interface Closure {
  type: string;
  start: string;
  end: string;
  reason: string;
}

export interface Spot {
  id: string;
  name: string;
  prefecture: string;
  municipality: string;
  address: string;
  lat: number;
  lng: number;
  indoor: boolean;
  beginnerOk: boolean;
  hours: string;
  hoursEstimated: boolean;
  use: string;
  notes: string[];
  closures: Closure[];
  price: string;
  reservation: string;
  features: string[];
  rules: string[];
  parking: string;
  sourceUrl: string;
  checkedOn: string;
}

export interface Position {
  lat: number;
  lng: number;
}

export const spots: Spot[] = generated;

export const prefectures = [...new Set(spots.map((s) => s.prefecture))];

export const useLabel: Record<string, string> = {
  regular: "一般利用あり",
  limited: "利用条件あり",
  schedule_check_required: "利用日の事前確認が必要",
};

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

/** 今日以降に関係する休場だけを文章にする。毎年の休場は常に表示する。 */
export function closureNotes(spot: Spot, today: string): string[] {
  const short = (d: string) => {
    const [m, day] = d.split("-").slice(-2);
    return `${Number(m)}/${Number(day)}`;
  };
  return spot.closures
    .filter((c) => c.type === "annual" || c.end >= today)
    .map((c) => {
      const period = c.start === c.end ? short(c.start) : `${short(c.start)}〜${short(c.end)}`;
      return `${period} ${c.reason}`;
    });
}
