import { expect, test } from "@playwright/test";

const enabled = Boolean(process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR);

test("利用規約とプライバシーポリシーを読んで地図に戻れる", async ({ page }) => {
  for (const [name, path] of [
    ["利用規約", "/terms"],
    ["プライバシーポリシー", "/privacy"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
    await page.getByText("問い合わせフォーム").scrollIntoViewIfNeeded();
    await expect(page.getByText("問い合わせフォーム")).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false
    );
    await page.getByRole("link", { name: "地図に戻る" }).click();
    await expect(page.locator("button.rail-card").first()).toBeVisible();
  }
});

test("設定がないビルドではアカウント機能を出さない", async ({ page }) => {
  test.skip(enabled);
  await page.goto("/");
  await page.locator(".tab", { hasText: "案内" }).click();
  await expect(page.getByRole("link", { name: "利用規約" })).toBeVisible();
  await expect(page.getByRole("region", { name: "アカウント" })).toHaveCount(0);
});

test("登録、再読み込み、ログアウト、再ログイン、退会ができる", async ({ page }, testInfo) => {
  test.skip(!enabled, "Firebase の認証エミュレーターが必要");
  const email = `${testInfo.project.name}-${Date.now()}@example.com`;
  const panel = page.getByRole("region", { name: "アカウント" });
  const open = async () => {
    await page.goto("/");
    await page.locator(".tab", { hasText: "案内" }).click();
  };
  const choose = async (button: string, account: "new" | "existing") => {
    const [popup] = await Promise.all([
      page.waitForEvent("popup"),
      panel.getByRole("button", { name: button }).click(),
    ]);
    if (account === "new") {
      // エミュレーターの画面は、準備が終わる前に押しても反応しない
      await expect(async () => {
        await popup.getByRole("button", { name: /Add new account/ }).click({ timeout: 1000 });
        await expect(popup.locator("#email-input")).toBeVisible({ timeout: 1000 });
      }).toPass();
      await popup.locator("#email-input").fill(email);
      await popup.locator("#display-name-input").fill("テスト 利用者");
      await popup.getByRole("button", { name: /Sign in with/ }).click();
    } else {
      await popup.getByText(email).click();
    }
  };

  await open();
  await choose("Googleで登録・ログイン", "new");
  await expect(panel.getByText(email)).toBeVisible();
  await open();
  await expect(panel.getByText(email)).toBeVisible();
  await panel.getByRole("button", { name: "ログアウト" }).click();
  await expect(panel.getByRole("button", { name: "Googleで登録・ログイン" })).toBeVisible();
  await choose("Googleで登録・ログイン", "existing");
  await panel.getByRole("button", { name: "退会" }).click();
  await panel.getByRole("button", { name: "やめる" }).click();
  await panel.getByRole("button", { name: "退会" }).click();
  await choose("削除する", "existing");
  await expect(panel.getByText("アカウントを削除しました")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Googleで登録・ログイン" })).toBeVisible();
});
