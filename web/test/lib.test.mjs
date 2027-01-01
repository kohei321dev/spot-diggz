import assert from "node:assert/strict";
import test from "node:test";
import { newSpotUrl, spotRequestUrl } from "../src/lib/contact.ts";
import { freshness } from "../src/lib/freshness.ts";
import { distanceKm, formatKm } from "../src/lib/geo.ts";
import { interpretPlaces } from "../src/lib/place.ts";

const place = (title, lng, lat, dataSource = null) => ({
  geometry: { type: "Point", coordinates: [lng, lat] },
  properties: { title, dataSource },
});

test("距離: 大阪駅から神戸駅は約30km", () => {
  const km = distanceKm({ lat: 34.7025, lng: 135.4959 }, { lat: 34.6795, lng: 135.178 });
  assert.ok(km > 28 && km < 31, String(km));
  assert.equal(formatKm(2.64), "直線 約2.6km");
  assert.equal(formatKm(29.2), "直線 約29km");
});

test("鮮度: 30日と180日を境に変わる", () => {
  const at = "2026-07-19T23:59:00+09:00";
  const after = (days, ms = 0) => new Date(Date.parse(at) + days * 86_400_000 + ms);
  assert.equal(freshness(at, at, after(30)), "fresh");
  assert.equal(freshness(at, at, after(30, 1)), "stale");
  assert.equal(freshness(at, at, after(180)), "stale");
  assert.equal(freshness(at, at, after(180, 1)), "expired");
  assert.equal(freshness(at, at, after(-1)), "expired", "未来の確認日は信用しない");
  assert.equal(freshness("不正", "不正", after(1)), "expired");
});

test("場所: 1つに決まれば採用し、経度と緯度を取り違えない", () => {
  const result = interpretPlaces("大津市", [
    place("滋賀県大津市", 135.85, 35.01),
    place("大津市歴史博物館", 135.85, 35.01, "3"),
    place("大阪府泉大津市", 135.41, 34.5),
  ]);
  // 「泉大津市」も末尾が一致するため、勝手に決めず選んでもらう
  assert.equal(result.kind, "choose");
  assert.deepEqual(interpretPlaces("滋賀県大津市", [place("滋賀県大津市", 135.85, 35.01)]), {
    kind: "found",
    origin: { label: "滋賀県大津市", lat: 35.01, lng: 135.85 },
  });
});

test("場所: 同名の地名は候補を出す", () => {
  const result = interpretPlaces("府中市", [
    place("東京都府中市", 139.47, 35.66),
    place("広島県府中市", 133.23, 34.56),
  ]);
  assert.equal(result.kind, "choose");
  assert.equal(result.candidates.length, 2);
});

test("場所: 駅名に対する無関係な地名を採用しない", () => {
  const result = interpretPlaces("神戸駅", [
    place("埼玉県羽生市神戸", 139.56, 36.14),
    place("東京都檜原村神戸", 139.12, 35.74),
  ]);
  assert.deepEqual(result, { kind: "none" });
});

test("場所: 番地の表記が違う1件は確認してもらう", () => {
  const result = interpretPlaces("和歌山市雑賀崎2017-2", [
    place("和歌山県和歌山市雑賀崎２０１７番地", 135.14, 34.19),
  ]);
  assert.equal(result.kind, "choose");
});

test("場所: 0件、異常な応答、範囲外の座標", () => {
  assert.deepEqual(interpretPlaces("あ", []), { kind: "none" });
  assert.deepEqual(interpretPlaces("あ", { error: "x" }), { kind: "error" });
  assert.deepEqual(interpretPlaces("大津市", [null, {}, place("滋賀県大津市", 35.01, 135.85)]), {
    kind: "none",
  });
});

test("問い合わせ: 施設名とIDを入力済みにし、記号があっても壊れない", () => {
  const spot = { id: "SV-27-02", name: "Hasco Skatepark & Skateshop" };
  const fix = new URL(spotRequestUrl("fix", spot)).searchParams;
  assert.equal(fix.get("entry.1166975139"), "登録されている情報を修正してほしい");
  assert.equal(fix.get("entry.790678984"), spot.name);
  assert.equal(fix.get("entry.1439766334"), spot.id);
  const remove = new URL(spotRequestUrl("remove", spot)).searchParams;
  assert.equal(remove.get("entry.1166975139"), "登録されている施設を削除してほしい");
  assert.equal(remove.get("entry.1487135833"), spot.name);
  assert.equal(remove.get("entry.606154513"), spot.id);
  assert.match(newSpotUrl, /^https:\/\/docs\.google\.com\/forms\//);
});
