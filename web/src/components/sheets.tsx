"use client";

import { useState } from "react";
import type { Spot } from "@/data/spots";
import { closureNotes, prefectures, useLabel } from "@/data/spots";
import { spotRequestUrl } from "@/lib/contact";
import { freshness } from "@/lib/freshness";
import type { Origin } from "@/lib/geo";
import { searchPlace } from "@/lib/place";
import type { PlaceResult } from "@/lib/place";
import type { Filters, Session } from "./types";

export function Scrim({ onClose, className = "" }: { onClose: () => void; className?: string }) {
  return <div className={`scrim ${className}`} onClick={onClose} aria-hidden />;
}

const unknown = "公式サイトで確認";

const freshnessNote = {
  fresh: "行く前に公式サイトで最新情報を確認してください。",
  stale: "営業時間や料金は確認から30日を過ぎています。変わっている可能性があるため、必ず公式サイトで確認してください。",
  expired: "情報が古くなっています。営業しているかどうかも含めて、必ず公式サイトで確認してください。",
};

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
  const state = freshness(spot.dynamicCheckedAt, spot.stableCheckedAt, new Date());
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
          {spot.survey ? (
            <span className="tag hot">調査情報</span>
          ) : (
            <span className={spot.use === "regular" ? "tag" : "tag hot"}>{useLabel[spot.use]}</span>
          )}
          {spot.beginnerOk && <span className="tag">初心者OK</span>}
        </p>
        <p className={`notice is-${state}`}>
          確認日 {spot.dynamicCheckedAt.slice(0, 10).replaceAll("-", "/")}。{freshnessNote[state]}
          {spot.survey && "地図の位置は住所からの目安で、実際の入口とずれることがあります。"}
        </p>
        <p className="kv">
          時間 <b>{spot.hours || unknown}</b>
          {spot.hoursEstimated && "（目安）"}
        </p>
        <p className="kv">
          料金 <b>{spot.price || unknown}</b>
        </p>
        <p className="kv">
          受付 <b>{spot.reservation || unknown}</b>
        </p>
        {spot.features.length > 0 && (
          <p className="kv">
            設備 <b>{spot.features.join(" · ")}</b>
          </p>
        )}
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
        {spot.rules.length > 0 && (
          <>
            <h3>ルール</h3>
            <ul className="rule-list">
              {spot.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </>
        )}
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
        <p className="report">
          情報が違うとき:{" "}
          <a href={spotRequestUrl("fix", spot)} target="_blank" rel="noopener noreferrer">
            修正を依頼
          </a>
          <a href={spotRequestUrl("remove", spot)} target="_blank" rel="noopener noreferrer">
            削除を依頼
          </a>
        </p>
      </div>
    </>
  );
}

/* 出発地シート */
export function OriginSheet({
  origin,
  locating,
  error,
  onLocate,
  onPick,
  onClear,
  onClose,
}: {
  origin: Origin | null;
  locating: boolean;
  /** 現在地を取得できなかった理由 */
  error: string;
  onLocate: () => void;
  onPick: (origin: Origin) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<PlaceResult | null>(null);

  const search = async () => {
    if (!query.trim() || searching) return;
    setSearching(true);
    setResult(null);
    const next = await searchPlace(query);
    setSearching(false);
    if (next.kind === "found") onPick(next.origin);
    else setResult(next);
  };

  return (
    <>
      <Scrim onClose={onClose} />
      <div className="sheet" role="dialog" aria-label="出発地">
        <div className="grip" />
        <h2>どこから探す？</h2>
        <p className="sub">
          {origin ? `いまの出発地: ${origin.label}` : "出発地から近い順に並べ替えます"}
        </p>
        <button className="btn primary wide" onClick={onLocate} disabled={locating}>
          {locating ? "現在地を取得中…" : "現在地を使う"}
        </button>
        {error && (
          <p className="kv" role="alert">
            {error}
          </p>
        )}
        <form
          className="field"
          onSubmit={(e) => {
            e.preventDefault();
            void search();
          }}
        >
          <label htmlFor="origin-place">地名・住所から探す</label>
          <div className="inline">
            <input
              id="origin-place"
              value={query}
              maxLength={100}
              onChange={(e) => {
                setQuery(e.target.value);
                setResult(null);
              }}
              placeholder="例：滋賀県大津市、難波"
            />
            <button className="mini-btn" type="submit" disabled={searching || !query.trim()}>
              {searching ? "検索中…" : "検索"}
            </button>
          </div>
          <p className="hint">入力した地名は国土地理院の住所検索に送信します。保存はしません。</p>
        </form>
        <div role="status">
          {result?.kind === "none" && (
            <p className="kv">
              見つかりませんでした。駅名や施設名ではなく、市区町村名や町名で入力してください。
            </p>
          )}
          {result?.kind === "error" && (
            <p className="kv">
              地名を検索できませんでした。時間をおいて試すか、現在地か都道府県の絞り込みを使ってください。
            </p>
          )}
          {result?.kind === "choose" && (
            <>
              <p className="kv">出発地にする場所を選んでください</p>
              <div className="hub-list">
                {result.candidates.map((c) => (
                  <button key={c.label} onClick={() => onPick(c)}>
                    {c.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="btn-row">
          {origin && (
            <button className="btn ghost" onClick={onClear}>
              出発地を解除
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
          <label>出発地からの直線距離</label>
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
            <p className="hint">「出発地」を決めると距離で絞り込めます</p>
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
