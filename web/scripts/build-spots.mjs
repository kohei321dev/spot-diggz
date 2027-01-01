// 正本の data/facilities.json と、調査で見つけた施設の data/survey-facilities.json から、画面に必要な項目だけを取り出す。
// dev と build の前に自動実行される。生成物は Git に含めない。
import { readFile, writeFile } from "node:fs/promises";

const source = new URL("../../data/facilities.json", import.meta.url);
const surveySource = new URL("../../data/survey-facilities.json", import.meta.url);
const output = new URL("../src/data/facilities.generated.json", import.meta.url);

const days = {
  daily: "毎日",
  weekday: "平日",
  weekend: "土日",
  monday: "月曜",
  tuesday: "火曜",
  wednesday: "水曜",
  thursday: "木曜",
  friday: "金曜",
  saturday: "土曜",
  sunday: "日曜",
};

const featureLabels = {
  indoor: "屋内",
  outdoor: "屋外",
  roof: "屋根あり",
  rooftop: "屋上",
  lighting: "照明",
  rental: "レンタル",
  "flat-area": "フラット",
  "beginner-area": "初心者エリア",
  concrete: "コンクリート",
  bank: "バンク",
  rail: "レール",
  box: "ボックス",
  ledge: "レッジ",
  stairs: "ステア",
  handrail: "ハンドレール",
  bowl: "ボウル",
  "quarter-ramp": "クォーター",
  "mini-ramp": "ミニランプ",
};

// 知らない値を黙って落とすと誤った表示になるため、ビルドを止めて気付けるようにする
const label = (table, key, id) => {
  if (!(key in table)) throw new Error(`${id}: 表示名が未定義の値です: ${key}`);
  return table[key];
};

const hoursText = (facility) => {
  // 営業時間が非該当・不明の施設は、空欄のまま表示せず対応を促す
  if (!facility.hours?.length) {
    throw new Error(`${facility.facilityId}: 営業時間がない施設の表示は未対応です`);
  }
  return facility.hours
    .map((entry) => {
      const day = label(days, entry.day, facility.facilityId);
      if (entry.closed) return `${day}休み`;
      if (entry.opens === "00:00" && entry.closes === "24:00") return `${day} 24時間`;
      return `${day} ${entry.opens}〜${entry.closes}`;
    })
    .join("、");
};

const { facilities } = JSON.parse(await readFile(source, "utf8"));

const verified = facilities
  .filter((f) => f.status === "verified" && f.activities.includes("skateboard"))
  .map((f) => ({
    id: f.facilityId,
    survey: false,
    name: f.name,
    prefecture: f.prefecture,
    municipality: f.municipality,
    address: f.address,
    lat: f.location.latitude,
    lng: f.location.longitude,
    indoor: f.features.includes("indoor"),
    beginnerOk: f.beginnerFriendly === true,
    hours: hoursText(f),
    hoursEstimated: f.hoursBasis === "conservative",
    use: f.generalUseStatus,
    notes: f.scheduleNotes ?? [],
    closures: f.closurePeriods ?? [],
    price: f.price,
    reservation: f.reservation,
    features: f.features.map((key) => label(featureLabels, key, f.facilityId)),
    rules: f.rules,
    parking: f.access?.parking ?? "",
    sourceUrl: f.sourceUrl,
    dynamicCheckedAt: f.dynamicVerifiedAt,
    stableCheckedAt: f.stableVerifiedAt,
  }));

const survey = JSON.parse(await readFile(surveySource, "utf8")).facilities.map((f) => ({
  id: f.id,
  survey: true,
  name: f.name,
  prefecture: f.prefecture,
  municipality: f.municipality,
  address: f.address,
  lat: f.latitude,
  lng: f.longitude,
  indoor: f.indoor === true,
  beginnerOk: f.beginnerFriendly === true,
  // 空文字は「確認できていない」。画面では公式サイトへ案内する
  hours: f.hours ?? "",
  hoursEstimated: false,
  use: "",
  notes: [...(f.closedDays ? [`休場: ${f.closedDays}`] : []), ...f.notices],
  closures: f.closurePeriods,
  price: f.price ?? "",
  reservation: f.reservation ?? "",
  features: f.sections,
  rules: f.rules,
  parking: "",
  sourceUrl: f.sourceUrl,
  dynamicCheckedAt: f.checkedAt,
  stableCheckedAt: f.checkedAt,
}));

const spots = [...verified, ...survey];
for (const s of spots) {
  if (!/^https?:\/\//.test(s.sourceUrl)) throw new Error(`${s.id}: 出典URLが不正です`);
  if (!(s.lat > 20 && s.lat < 46 && s.lng > 122 && s.lng < 154)) {
    throw new Error(`${s.id}: 座標が日本の範囲外です`);
  }
}
if (new Set(spots.map((s) => s.id)).size !== spots.length) throw new Error("施設IDが重複しています");

await writeFile(output, `${JSON.stringify(spots, null, 2)}\n`);
console.log(`施設データを生成しました: ${spots.length}件（うち調査情報 ${survey.length}件）`);
