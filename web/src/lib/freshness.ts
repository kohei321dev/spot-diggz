// internal/facility/freshness.go と同じ期限
const dynamicDays = 30;
const stableDays = 180;

export type Freshness = "fresh" | "stale" | "expired";

/**
 * stale: 営業時間や料金の確認から30日を超えた
 * expired: 場所や設備の確認からも180日を超えた
 */
export function freshness(dynamicAt: string, stableAt: string, now: Date): Freshness {
  const within = (at: string, days: number) => {
    const age = now.getTime() - Date.parse(at);
    return age >= 0 && age <= days * 86_400_000;
  };
  if (!within(stableAt, stableDays)) return "expired";
  return within(dynamicAt, dynamicDays) ? "fresh" : "stale";
}
