"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { accountErrorMessage, openAccount } from "@/lib/auth";
import type { Account, AccountClient } from "@/lib/auth";

export function AccountPanel() {
  const [client, setClient] = useState<AccountClient | null>(null);
  /** undefined: ログイン状態を確認中 */
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    let stop = () => {};
    openAccount((next) => active && setAccount(next)).then(
      (opened) => {
        stop = opened.stop;
        if (active) setClient(opened);
        else stop();
      },
      () => active && setMessage("アカウント機能を読み込めませんでした。ページを再読み込みしてください")
    );
    return () => {
      active = false;
      stop();
    };
  }, []);

  const run = async (action: () => Promise<void>, done: string) => {
    setBusy(true);
    setMessage("");
    try {
      await action();
      setConfirming(false);
      setMessage(done);
    } catch (error) {
      setMessage(accountErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="account" aria-label="アカウント">
      <h2>アカウント</h2>
      {client && account === null && (
        <>
          <p className="sub">
            地図と施設情報は、登録しなくても見られます。登録すると、<Link href="/terms">利用規約</Link>と
            <Link href="/privacy">プライバシーポリシー</Link>に同意したことになります。
          </p>
          <button
            className="btn primary"
            disabled={busy}
            onClick={() => run(client.login, "ログインしました")}
          >
            Googleで登録・ログイン
          </button>
        </>
      )}
      {client && account && (
        <>
          <p className="sub">
            {account.name && <b>{account.name}</b>} {account.email}
          </p>
          {confirming ? (
            <>
              <p className="sub">
                アカウントを削除します。元に戻せません。本人確認のため、もう一度Googleにログインします。
              </p>
              <div className="btn-row">
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() => run(client.remove, "アカウントを削除しました")}
                >
                  削除する
                </button>
                <button className="btn ghost" disabled={busy} onClick={() => setConfirming(false)}>
                  やめる
                </button>
              </div>
            </>
          ) : (
            <div className="btn-row">
              <button
                className="btn"
                disabled={busy}
                onClick={() => run(client.logout, "ログアウトしました")}
              >
                ログアウト
              </button>
              <button className="btn ghost" disabled={busy} onClick={() => setConfirming(true)}>
                退会
              </button>
            </div>
          )}
        </>
      )}
      <p className="sub" role="status">
        {message || (account === undefined ? "ログイン状態を確認しています…" : "")}
      </p>
    </section>
  );
}
