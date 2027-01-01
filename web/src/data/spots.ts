import generated from "./facilities.generated.json";

export interface Closure {
  type: string;
  start: string;
  end: string;
  reason: string;
}

export interface Spot {
  id: string;
  /** 調査で見つけた施設。位置は住所からの目安で、空の項目は未確認 */
  survey: boolean;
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
  dynamicCheckedAt: string;
  stableCheckedAt: string;
}

export const spots: Spot[] = generated;

const prefectureOrder =
  "北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県".split(
    " "
  );

/** 掲載施設がある都道府県。北から順 */
export const prefectures = prefectureOrder.filter((p) => spots.some((s) => s.prefecture === p));

export const useLabel: Record<string, string> = {
  regular: "一般利用あり",
  limited: "利用条件あり",
  schedule_check_required: "利用日の事前確認が必要",
};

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
