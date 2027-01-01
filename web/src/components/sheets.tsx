"use client";

import type { Spot } from "@/data/spots";
import { closureNotes, prefectures, useLabel } from "@/data/spots";
import type { Filters, Session } from "./types";

export function Scrim({ onClose, className = "" }: { onClose: () => void; className?: string }) {
  return <div className={`scrim ${className}`} onClick={onClose} aria-hidden />;
}

/* スポット詳細シート */
export function SpotSheet({
  spot,
  distance,
  fav,
  onToggleFav,
  onClose,
  onPlan,
}: {
  spot: Spot;
  distance: string | null;
  fav: boolean;
  onToggleFav: () => void;
  onClose: () => void;
  /** 募集機能の試作を有効にしたときだけ渡す */
  onPlan?: () => void;
}) {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
  const notes = [...closureNotes(spot, today), ...spot.notes];
  const route = `https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}`;

  return (
    <>
      <Scrim onClose={onClose} className="spot-scrim" />
      <div className="sheet spot" role="dialog" aria-label="スポット詳細">
        <div className="grip" />
        <h2>{spot.name}</h2>
        <p className="sub">
          {spot.address}
          {distance && ` · ${distance}`}
        </p>
        <p>
          <span className={spot.use === "regular" ? "tag" : "tag hot"}>{useLabel[spot.use]}</span>
          {spot.beginnerOk && <span className="tag">初心者OK</span>}
        </p>
        <p className="notice">
          {spot.checkedOn.replaceAll("-", "/")} 時点の情報です。行く前に公式サイトで確認してください。
        </p>
        <p className="kv">
          時間 <b>{spot.hours}</b>
          {spot.hoursEstimated && "（目安）"}
        </p>
        <p className="kv">
          料金 <b>{spot.price}</b>
        </p>
        <p className="kv">
          受付 <b>{spot.reservation}</b>
        </p>
        <p className="kv">
          設備 <b>{spot.features.join(" · ")}</b>
        </p>
        {spot.parking && (
          <p className="kv">
            駐車場 <b>{spot.parking}</b>
          </p>
        )}
        {notes.length > 0 && (
          <>
            <h3>営業の注意</h3>
            <ul className="rule-list">
              {notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </>
        )}
        <h3>ルール</h3>
        <ul className="rule-list">
          {spot.rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        {onPlan && (
          <div className="btn-row">
            <button className="btn" onClick={onPlan}>
              ここで募集する
            </button>
          </div>
        )}
        <div className="btn-row">
          <a className="btn primary" href={spot.sourceUrl} target="_blank" rel="noopener noreferrer">
            公式サイト
          </a>
          <a className="btn" href={route} target="_blank" rel="noopener noreferrer">
            経路を見る
          </a>
        </div>
        <div className="btn-row">
          <button className="btn" onClick={onToggleFav} aria-pressed={fav}>
            {fav ? "保存済み" : "お気に入り"}
          </button>
          <button className="btn ghost" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </>
  );
}

/* フィルターシート */
const distances = [5, 10, 20, 50];

export function FilterSheet({
  value,
  located,
  onChange,
  onApply,
  onReset,
  onClose,
}: {
  value: Filters;
  located: boolean;
  onChange: (f: Filters) => void;
  onApply: () => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const chip = (on: boolean) => (on ? "chip on" : "chip");
  return (
    <>
      <Scrim onClose={onClose} />
      <div className="sheet" role="dialog" aria-label="フィルター">
        <div className="grip" />
        <h2>絞り込み</h2>
        <div className="field">
          <label>都道府県</label>
          <div className="chips">
            {[null, ...prefectures].map((p) => (
              <button
                key={p ?? "all"}
                className={chip(value.prefecture === p)}
                aria-pressed={value.prefecture === p}
                onClick={() => onChange({ ...value, prefecture: p })}
              >
                {p ?? "すべて"}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label>現在地からの直線距離</label>
          {located ? (
            <div className="chips">
              {[null, ...distances].map((d) => (
                <button
                  key={d ?? "all"}
                  className={chip(value.distanceKm === d)}
                  aria-pressed={value.distanceKm === d}
                  onClick={() => onChange({ ...value, distanceKm: d })}
                >
                  {d ? `${d}km以内` : "指定なし"}
                </button>
              ))}
            </div>
          ) : (
            <p className="hint">「現在地」ボタンを押すと距離で絞り込めます</p>
          )}
        </div>
        <label className="check-row">
          <input
            type="checkbox"
            checked={value.indoorOnly}
            onChange={(e) => onChange({ ...value, indoorOnly: e.target.checked })}
          />
          屋内あり
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={value.beginnerOk}
            onChange={(e) => onChange({ ...value, beginnerOk: e.target.checked })}
          />
          初心者OKのみ
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={value.favOnly}
            onChange={(e) => onChange({ ...value, favOnly: e.target.checked })}
          />
          お気に入りのみ
        </label>
        <div className="btn-row">
          <button className="btn ghost" onClick={onReset}>
            リセット
          </button>
          <button className="btn primary" onClick={onApply}>
            適用
          </button>
        </div>
      </div>
    </>
  );
}

/* 作成ハブ */
export function HubSheet({
  onSession,
  onSpot,
  onClose,
}: {
  onSession: () => void;
  onSpot: () => void;
  onClose: () => void;
}) {
  return (
    <>
      <Scrim onClose={onClose} />
      <div className="sheet" role="dialog" aria-label="作成">
        <div className="grip" />
        <h2>いま何したい？</h2>
        <p className="sub">2択から選ぶだけ</p>
        <div className="hub-list">
          <button onClick={onSession}>
            <span>
              セッション募集を作る
              <small>今日・今週の滑り仲間を集める</small>
            </span>
          </button>
          <button onClick={onSpot}>
            <span>
              スポットを提案する
              <small>パークや練習場所を地図に載せる（会員）</small>
            </span>
          </button>
        </div>
        <div className="btn-row">
          <button className="btn ghost" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </>
  );
}

/* ログイン壁 */
export function LoginWall({
  onLogin,
  onClose,
}: {
  onLogin: () => void;
  onClose: () => void;
}) {
  return (
    <>
      <Scrim onClose={onClose} />
      <div className="sheet center" role="dialog" aria-label="ログイン要求">
        <h2>この先はログインが必要です</h2>
        <p className="sub">出発地や位置情報は保存しません</p>
        <div className="btn-row col">
          <button className="btn primary" onClick={onLogin}>
            Googleで続行（モック）
          </button>
          <button className="btn ghost" onClick={onClose}>
            あとで
          </button>
        </div>
      </div>
    </>
  );
}

/* サブスク誘導 */
export function PremiumSheet({
  session,
  onLogin,
  onUpgrade,
  onClose,
}: {
  session: Session;
  onLogin: () => void;
  onUpgrade: () => void;
  onClose: () => void;
}) {
  return (
    <>
      <Scrim onClose={onClose} />
      <div className="sheet" role="dialog" aria-label="会員案内">
        <div className="grip" />
        <h2>スポット登録はdiggz+で</h2>
        <p className="sub">月3件までスポットを提案できます</p>
        <ul className="rule-list">
          <li>スポットの提案・編集（月3件）</li>
          <li>20km以遠のスポット・募集も閲覧可</li>
          <li>募集の参加者リストと到着予定を表示</li>
        </ul>
        <div className="btn-row col">
          {session === "guest" ? (
            <button className="btn primary" onClick={onLogin}>
              登録・ログインして続ける
            </button>
          ) : (
            <button className="btn primary" onClick={onUpgrade}>
              diggz+に登録する（モック）
            </button>
          )}
          <button className="btn ghost" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </>
  );
}
