// Firebase は「案内」タブを開いたときだけ読み込む。地図だけを見る人には読み込ませない
import type { Auth } from "firebase/auth";

// ブラウザに公開される識別子。秘密の値は入れない
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const emulator = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR;

/** 設定がないビルドではアカウント機能を表示しない */
export const accountEnabled = Object.values(config).every(Boolean);

export interface Account {
  name: string;
  email: string;
}

export interface AccountClient {
  login: () => Promise<void>;
  logout: () => Promise<void>;
  /** 本人確認のため、もう一度ログインしてから削除する */
  remove: () => Promise<void>;
  /** 監視をやめる */
  stop: () => void;
}

let authPromise: Promise<Auth> | null = null;

async function loadAuth(): Promise<Auth> {
  const [{ initializeApp }, { connectAuthEmulator, getAuth }] = await Promise.all([
    import("firebase/app"),
    import("firebase/auth"),
  ]);
  const auth = getAuth(initializeApp(config));
  auth.languageCode = "ja";
  if (emulator) connectAuthEmulator(auth, emulator, { disableWarnings: true });
  return auth;
}

export async function openAccount(
  onChange: (account: Account | null) => void
): Promise<AccountClient> {
  authPromise ??= loadAuth().catch((error) => {
    authPromise = null; // 通信障害のあとで、もう一度読み込めるようにする
    throw error;
  });
  const auth = await authPromise;
  const sdk = await import("firebase/auth");
  const provider = new sdk.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const stop = sdk.onAuthStateChanged(auth, (user) =>
    onChange(user && { name: user.displayName ?? "", email: user.email ?? "" })
  );
  return {
    login: async () => {
      await sdk.signInWithPopup(auth, provider);
    },
    logout: () => sdk.signOut(auth),
    remove: async () => {
      if (!auth.currentUser) return;
      const { user } = await sdk.reauthenticateWithPopup(auth.currentUser, provider);
      await sdk.deleteUser(user);
    },
    stop,
  };
}

/** 利用者に見せる説明。自分で画面を閉じたときは何も出さない */
export function accountErrorMessage(error: unknown): string {
  const code =
    typeof error === "object" && error && "code" in error ? String(error.code) : "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
    case "auth/user-cancelled":
      return "";
    case "auth/popup-blocked":
      return "ログイン画面を開けませんでした。ブラウザでポップアップを許可してください";
    case "auth/network-request-failed":
      return "通信できませんでした。接続を確認してもう一度お試しください";
    case "auth/user-mismatch":
      return "登録したときと同じGoogleアカウントを選んでください";
    case "auth/user-disabled":
      return "このアカウントは利用できません";
    default:
      return "処理できませんでした。時間をおいてもう一度お試しください";
  }
}
