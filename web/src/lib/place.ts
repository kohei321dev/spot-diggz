import type { Origin } from "./geo";
import { normalize } from "./text.ts";

const endpoint = "https://msearch.gsi.go.jp/address-search/AddressSearch";
const maxCandidates = 8;

export type PlaceResult =
  /** 1か所に決まった */
  | { kind: "found"; origin: Origin }
  /** 利用者に選んでもらう */
  | { kind: "choose"; candidates: Origin[] }
  | { kind: "none" }
  | { kind: "error" };

/**
 * 国土地理院の検索結果から出発地を決める。
 * 結果には入力と関係の薄い地名が混ざるため、入力を含む住所だけを採用する。
 * 1件だけ返った住所は番地の書き方が違うだけのことが多いので、確認のうえで使えるようにする。
 */
export function interpretPlaces(query: string, response: unknown): PlaceResult {
  if (!Array.isArray(response)) return { kind: "error" };
  const places: Origin[] = [];
  for (const item of response) {
    const label: unknown = item?.properties?.title;
    const [lng, lat]: unknown[] = item?.geometry?.coordinates ?? [];
    // dataSource があるものは山や川、施設名で、どこの市区町村か分からないため使わない
    if (typeof label !== "string" || item.properties.dataSource) continue;
    if (typeof lat !== "number" || typeof lng !== "number") continue;
    // 日本の範囲外は座標の異常として捨てる
    if (lat < 20 || lat > 46 || lng < 122 || lng > 154) continue;
    if (!places.some((p) => p.label === label)) places.push({ label, lat, lng });
  }

  const words = normalize(query).replace(/\s+/g, "");
  const exact = places.filter((p) => normalize(p.label).endsWith(words));
  const matched = exact.length ? exact : places.filter((p) => normalize(p.label).includes(words));
  if (matched.length === 1) return { kind: "found", origin: matched[0] };
  if (matched.length > 1) return { kind: "choose", candidates: matched.slice(0, maxCandidates) };
  return places.length === 1 ? { kind: "choose", candidates: places } : { kind: "none" };
}

export async function searchPlace(query: string): Promise<PlaceResult> {
  try {
    const response = await fetch(`${endpoint}?q=${encodeURIComponent(query.trim())}`, {
      signal: AbortSignal.timeout(10_000),
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    return response.ok ? interpretPlaces(query, await response.json()) : { kind: "error" };
  } catch {
    return { kind: "error" };
  }
}
