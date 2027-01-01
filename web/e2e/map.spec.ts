import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const gsi = "https://msearch.gsi.go.jp/**";
const place = (title: string, lng: number, lat: number) => ({
  geometry: { type: "Point", coordinates: [lng, lat] },
  properties: { title, dataSource: null },
});
const cards = (page: Page) => page.locator("button.rail-card");
const openOrigin = (page: Page) =>
  page.getByRole("button", { name: "出発地", exact: true }).click();
const searchPlace = async (page: Page, text: string) => {
  await page.getByLabel("地名・住所から探す").fill(text);
  await page.getByRole("button", { name: "検索", exact: true }).click();
};

test.beforeEach(async ({ page }) => {
  // 外部サービスには接続しない
  await page.route("https://tile.openstreetmap.org/**", (route) => route.abort());
  await page.route(gsi, (route) => route.abort());
  await page.goto("/");
  await expect(page.locator(".pin").first()).toBeAttached();
});

test("全施設を表示し、画面が横にはみ出さない", async ({ page }) => {
  const count = await cards(page).count();
  expect(count).toBeGreaterThan(0);
  await expect(page.locator(".pin")).toHaveCount(count);
  await expect(page.getByText(`スポット ${count}件`)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await expect(page.getByText(/混雑|会員になる|募集|モック/)).toHaveCount(0);
});

test("検索と絞り込みが一覧とピンの両方に効く", async ({ page }) => {
  await page.getByLabel("施設を検索").fill("奈良 ボウル");
  await expect(cards(page)).toHaveCount(1);
  await expect(page.locator(".pin")).toHaveCount(1);
  await page.getByLabel("施設を検索").fill("該当しない施設名");
  await page.getByRole("button", { name: "条件をすべて解除" }).click();
  await page.getByRole("button", { name: "絞り込み" }).click();
  await expect(page.getByText("「出発地」を決めると距離で絞り込めます")).toBeVisible();
  await page.getByRole("button", { name: "和歌山県", exact: true }).click();
  await page.getByRole("button", { name: "適用" }).click();
  await expect(cards(page)).toHaveCount(3);
  await expect(page.locator(".pin")).toHaveCount(3);
});

test("地名から近い順に並べ、距離で絞り、解除できる", async ({ page }) => {
  await page.route(gsi, (route) =>
    route.fulfill({ json: [place("奈良県奈良市", 135.8048, 34.6851)] })
  );
  const all = await cards(page).count();
  await openOrigin(page);
  await searchPlace(page, "奈良市");
  await expect(page.getByText("奈良県奈良市から近い順")).toBeVisible();
  await expect(cards(page).first()).toContainText("ロートスケートボードパーク奈良");
  await expect(cards(page).first()).toContainText("直線 約");
  await expect(cards(page).first()).toBeInViewport({ ratio: 0.9 });

  await page.getByRole("button", { name: "絞り込み" }).click();
  await page.getByRole("button", { name: "5km以内", exact: true }).click();
  await page.getByRole("button", { name: "適用" }).click();
  await expect(cards(page)).toHaveCount(1);

  await openOrigin(page);
  await page.getByRole("button", { name: "出発地を解除" }).click();
  await expect(cards(page)).toHaveCount(all);
});

test("同名の地名は選んでもらう", async ({ page }) => {
  await page.route(gsi, (route) =>
    route.fulfill({
      json: [place("東京都府中市", 139.47, 35.66), place("広島県府中市", 133.23, 34.56)],
    })
  );
  await openOrigin(page);
  await searchPlace(page, "府中市");
  await page.getByRole("button", { name: "広島県府中市" }).click();
  await expect(page.getByText("広島県府中市から近い順")).toBeVisible();
});

test("見つからない場合と通信障害を区別して案内する", async ({ page }) => {
  await openOrigin(page);
  await searchPlace(page, "奈良市");
  await expect(page.getByText("地名を検索できませんでした")).toBeVisible();
  await page.route(gsi, (route) => route.fulfill({ json: [] }));
  await searchPlace(page, "神戸駅");
  await expect(page.getByText("見つかりませんでした")).toBeVisible();
});

test("現在地は送信しない。拒否されたら理由を出す", async ({ page, context }) => {
  const sent: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith("https://tile.openstreetmap.org/")) sent.push(request.url());
  });
  await openOrigin(page);
  await page.getByRole("button", { name: "現在地を使う" }).click();
  await expect(page.getByText("位置情報が許可されていません")).toBeVisible();
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 34.6851, longitude: 135.8048 });
  await page.getByRole("button", { name: "現在地を使う" }).click();
  await expect(page.getByText("現在地から近い順")).toBeVisible();
  expect(sent.filter((url) => /34\.68|135\.80|msearch/.test(url))).toEqual([]);
});

test("詳細に確認日と公式リンクを出し、お気に入りを保存する", async ({ page }) => {
  // 確認日から100日後。営業情報だけが古い状態
  await page.clock.setFixedTime(new Date("2026-10-27T12:00:00+09:00"));
  await cards(page).first().click();
  const sheet = page.getByRole("dialog", { name: "スポット詳細" });
  await expect(sheet.getByText("確認から30日を過ぎています")).toBeVisible();
  await expect(sheet.getByRole("link", { name: "公式サイト" })).toHaveAttribute("href", /^https:/);
  await sheet.getByRole("button", { name: "お気に入り" }).click();
  await sheet.getByRole("button", { name: "閉じる" }).click();
  await page.reload();
  await page.locator(".tab", { hasText: "お気に入り" }).click();
  await expect(page.locator(".card")).toHaveCount(1);
});

test("調査情報は目安と分かり、未確認の項目は公式サイトへ案内する", async ({ page }) => {
  await page.getByLabel("施設を検索").fill("美里公園");
  await expect(cards(page)).toHaveCount(1);
  await cards(page).first().click();
  const sheet = page.getByRole("dialog", { name: "スポット詳細" });
  await expect(sheet.getByText("調査情報", { exact: true })).toBeVisible();
  await expect(sheet.getByText("地図の位置は住所からの目安")).toBeVisible();
  await expect(sheet.getByText("料金 公式サイトで確認")).toBeVisible();
});

test("問い合わせと施設の依頼フォームを開ける", async ({ page }) => {
  await cards(page).first().click();
  const sheet = page.getByRole("dialog", { name: "スポット詳細" });
  await expect(sheet.getByRole("link", { name: "修正を依頼" })).toHaveAttribute("href", /OSK-F001/);
  await expect(sheet.getByRole("link", { name: "削除を依頼" })).toHaveAttribute("href", /OSK-F001/);
  await sheet.getByRole("button", { name: "閉じる" }).click();
  await page.locator(".tab", { hasText: "案内" }).click();
  for (const name of ["載っていないスケートパークを知らせる", "質問・不具合・お問い合わせ"]) {
    await expect(page.getByRole("link", { name })).toHaveAttribute("href", /docs\.google\.com\/forms/);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test("セキュリティヘッダーを返す", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["permissions-policy"]).toContain("geolocation=(self)");
});
