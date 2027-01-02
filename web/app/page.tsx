"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { plans } from "@/data/preview";
import { spots } from "@/data/spots";
import type { Spot } from "@/data/spots";
import { accountEnabled } from "@/lib/auth";
import { contactUrl, newSpotUrl } from "@/lib/contact";
import { distanceKm, formatKm } from "@/lib/geo";
import type { Origin } from "@/lib/geo";
import { normalize } from "@/lib/text";
import { AccountPanel } from "@/components/AccountPanel";
import type { Filters, Session, Tab } from "@/components/types";
import { defaultFilters } from "@/components/types";
import {
  FilterSheet,
  HubSheet,
  LoginWall,
  OriginSheet,
  PremiumSheet,
  SpotSheet,
} from "@/components/sheets";
import { SessionForm, SpotForm } from "@/components/flows";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false });

// ログイン・会員・募集は未実装の試作。既定では表示しない
const preview = process.env.NEXT_PUBLIC_PREVIEW === "1";
const favsKey = "spotdiggz.favs";

type Sheet =
  | null
  | "spot"
  | "filter"
  | "origin"
  | "hub"
  | "session"
  | "spotForm"
  | "login"
  | "premium";

const locationErrors: Record<number, string> = {
  1: "位置情報が許可されていません。ブラウザの設定で許可するか、都道府県で絞り込んでください",
  2: "現在地を取得できませんでした。都道府県で絞り込めます",
  3: "現在地の取得に時間がかかっています。もう一度お試しください",
};

export default function Home() {
  const [tab, setTab] = useState<Tab>("map");
  const [session, setSession] = useState<Session>("guest");
  const [sheet, setSheet] = useState<Sheet>(null);
  const [spotId, setSpotId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [applied, setApplied] = useState<Filters>(defaultFilters);
  const [favs, setFavs] = useState<string[]>([]);
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [message, setMessage] = useState("");
  const [joined, setJoined] = useState<string[]>([]);
  const [pending, setPending] = useState<"session" | "premium" | null>(null);

  // お気に入りはこの端末のブラウザにだけ保存する
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(favsKey) ?? "[]");
      if (Array.isArray(saved)) setFavs(spots.map((s) => s.id).filter((id) => saved.includes(id)));
    } catch {
      // 保存領域が使えない、または壊れている場合は空から始める
    }
  }, []);

  const toggleFav = (id: string) => {
    const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
    setFavs(next);
    try {
      localStorage.setItem(favsKey, JSON.stringify(next));
    } catch {
      setMessage("このブラウザではお気に入りを保存できません。閉じると消えます");
    }
  };

  const pickOrigin = (next: Origin) => {
    setOrigin(next);
    setLocationError("");
    setSheet((current) => (current === "origin" ? null : current));
  };

  // 現在地は画面内の計算だけに使い、保存も送信もしない
  const locate = () => {
    if (!navigator.geolocation) {
      setLocationError(locationErrors[2]);
      return;
    }
    setLocating(true);
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        pickOrigin({ label: "現在地", lat: coords.latitude, lng: coords.longitude });
        setLocating(false);
      },
      (error) => {
        setLocationError(locationErrors[error.code] ?? locationErrors[2]);
        setLocating(false);
      },
      { timeout: 10_000, maximumAge: 60_000 }
    );
  };

  const favOnlyIds = applied.favOnly ? favs : null;
  const visible = useMemo(() => {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    const km = (s: Spot) => (origin ? distanceKm(origin, s) : 0);
    return spots
      .filter((s) => {
        const text = normalize(`${s.name} ${s.address} ${s.features.join(" ")}`);
        return (
          words.every((w) => text.includes(w)) &&
          (!applied.prefecture || s.prefecture === applied.prefecture) &&
          (!origin || !applied.distanceKm || km(s) <= applied.distanceKm) &&
          (!applied.indoorOnly || s.indoor) &&
          (!applied.beginnerOk || s.beginnerOk) &&
          (!favOnlyIds || favOnlyIds.includes(s.id))
        );
      })
      .sort((a, b) => km(a) - km(b));
  }, [query, applied, favOnlyIds, origin]);

  // 並びが変わったら先頭を見せる。ブラウザは直前に見ていたカードの位置を保とうとする
  const railRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    railRef.current?.scrollTo({ left: 0, top: 0, behavior: "instant" });
  }, [visible]);

  const spot = spots.find((s) => s.id === spotId) ?? null;
  const filterOn = JSON.stringify(applied) !== JSON.stringify(defaultFilters);
  const distanceOf = (s: Spot) => (origin ? formatKm(distanceKm(origin, s)) : null);

  const resetFilters = () => {
    setFilters(defaultFilters);
    setApplied(defaultFilters);
  };

  // 広い画面では詳細を開いたままタブを押せるため、切替時にシートを閉じる
  const goTab = (next: Tab) => {
    setSheet(null);
    setTab(next);
  };

  const openSpot = (id: string) => {
    setSpotId(id);
    setSheet("spot");
  };

  const startSession = () => {
    setPending("session");
    if (session === "guest") {
      setSheet("login");
      return;
    }
    setSheet("session");
  };

  const startSpot = () => {
    setPending("premium");
    if (session !== "plus") {
      setSheet("premium");
      return;
    }
    setSheet("spotForm");
  };

  return (
    <div className="shell">
      <div className="view">
        {tab === "map" && (
          <>
            <MapView spots={visible} activeId={spotId} position={origin} onSelect={openSpot} />
            <div className="panel">
              <div className="map-tools">
                <input
                  className="search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="施設名・地名・設備"
                  aria-label="施設を検索"
                />
                <button
                  className={filterOn ? "tool-btn on" : "tool-btn"}
                  onClick={() => {
                    setFilters(applied);
                    setSheet("filter");
                  }}
                >
                  絞り込み
                </button>
              </div>
              {message && (
                <p className="toast" role="status">
                  {message}
                  <button onClick={() => setMessage("")} aria-label="お知らせを閉じる">
                    ×
                  </button>
                </p>
              )}
              <div className="rail-head">
                <div>
                  <p className="rail-title" aria-live="polite">
                    スポット {visible.length}件
                  </p>
                  <p className="rail-sub">
                    {origin ? `${origin.label}から近い順` : "公式情報をもとに掲載"}
                    <span className="swipe-hint"> · 左右にスワイプ</span>
                  </p>
                </div>
                <button
                  className={origin ? "tool-btn on" : "tool-btn"}
                  onClick={() => setSheet("origin")}
                >
                  出発地
                </button>
              </div>
              <div className="rail" ref={railRef}>
                {visible.map((s) => (
                  <button
                    key={s.id}
                    className={sheet === "spot" && s.id === spotId ? "rail-card on" : "rail-card"}
                    onClick={() => openSpot(s.id)}
                  >
                    <p className="name">{s.name}</p>
                    <p className="meta">
                      {s.prefecture}
                      {s.municipality}
                      {origin && ` · ${distanceOf(s)}`}
                    </p>
                    <p className="now">{s.price || "料金は公式サイトで確認"}</p>
                  </button>
                ))}
                {visible.length === 0 && (
                  <div className="rail-card">
                    <p className="name">条件に合う場所がありません</p>
                    <button
                      className="mini-btn"
                      onClick={() => {
                        setQuery("");
                        resetFilters();
                      }}
                    >
                      条件をすべて解除
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {preview && tab === "plans" && (
          <div className="page">
            <h1>近くで進行中</h1>
            <p className="sub">セッション募集の一覧（ダミー）</p>
            {plans.map((p) => (
              <div key={p.id} className="card">
                <p className="title">{p.title}</p>
                <p className="meta">
                  {p.spotName} · {p.when}
                </p>
                <div className="row">
                  <span>
                    <span className="tag hot">{p.category}</span>
                    <span className="tag">{p.level}</span>
                    <span className="tag">{p.members}</span>
                  </span>
                  <button
                    className={joined.includes(p.id) ? "mini-btn" : "mini-btn primary"}
                    onClick={() =>
                      setJoined((j) => (j.includes(p.id) ? j : [...j, p.id]))
                    }
                  >
                    {joined.includes(p.id) ? "参加中" : "参加する"}
                  </button>
                </div>
              </div>
            ))}
            <div className="btn-row">
              <button className="btn primary" onClick={startSession}>
                募集を作る
              </button>
            </div>
          </div>
        )}

        {tab === "favs" && (
          <div className="page">
            <h1>お気に入り</h1>
            <p className="sub">{favs.length}件 · この端末のブラウザに保存されます</p>
            {favs.length === 0 && (
              <div className="empty">
                <p className="t">まだお気に入りはありません</p>
                <p className="d">スポットの詳細画面で保存できます</p>
                <button className="mini-btn primary" onClick={() => setTab("map")}>
                  スポットを探す
                </button>
              </div>
            )}
            {spots
              .filter((s) => favs.includes(s.id))
              .map((s) => (
                <div key={s.id} className="card">
                  <p className="title">{s.name}</p>
                  <p className="meta">
                    {s.prefecture}
                    {s.municipality}
                    {origin && ` · ${distanceOf(s)}`}
                  </p>
                  <div className="row">
                    <button className="mini-btn" onClick={() => toggleFav(s.id)}>
                      外す
                    </button>
                    <button
                      className="mini-btn primary"
                      onClick={() => {
                        setTab("map");
                        openSpot(s.id);
                      }}
                    >
                      地図で見る
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}

        {tab === "menu" && (
          <div className="page">
            <h1>このサイトについて</h1>
            <div className="about">
              <p>
                スケートボードができる施設を、自治体や運営者の公式情報をもとに掲載しています。現在は
                {spots.length}施設です。すべての施設を網羅しているわけではありません。
              </p>
              <p>
                営業時間、料金、ルールは変わることがあります。各施設の確認日を見たうえで、行く前に公式サイトで確認してください。
              </p>
              <p>
                現在地は距離の計算にだけ使い、送信も保存もしません。出発地に入力した地名は、場所を調べるために国土地理院の住所検索へ送信します。お気に入りはこの端末のブラウザにだけ保存します。地図の画像は
                OpenStreetMap から読み込みます。
              </p>
              <p>
                問い合わせと依頼には Google
                フォームを使います。施設詳細から開くと、施設名と施設IDが入力された状態になります。
              </p>
            </div>
            <a className="menu-row" href={newSpotUrl} target="_blank" rel="noopener noreferrer">
              載っていないスケートパークを知らせる
            </a>
            <a className="menu-row" href={contactUrl} target="_blank" rel="noopener noreferrer">
              質問・不具合・お問い合わせ
            </a>
            {accountEnabled && <AccountPanel />}
            <p className="legal">
              <Link href="/terms">利用規約</Link>
              <Link href="/privacy">プライバシーポリシー</Link>
            </p>
            {preview && (
              <>
                <p className="sub">以下は未実装の試作です</p>
                {session === "guest" ? (
                  <button className="menu-row" onClick={() => setSheet("login")}>
                    登録・ログイン
                  </button>
                ) : (
                  <button className="menu-row" onClick={() => setSession("guest")}>
                    ログアウト（モック）
                  </button>
                )}
                <button className="menu-row" onClick={startSession}>
                  セッション募集を作る
                </button>
                <button className="menu-row" onClick={startSpot}>
                  スポットを提案する
                  <span className="plus">diggz+</span>
                </button>
                {session !== "plus" && (
                  <button className="menu-row" onClick={() => setSheet("premium")}>
                    diggz+に登録する
                    <span className="plus">diggz+</span>
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {sheet === "spot" && spot && (
          <SpotSheet
            spot={spot}
            distance={distanceOf(spot)}
            fav={favs.includes(spot.id)}
            onToggleFav={() => toggleFav(spot.id)}
            onClose={() => setSheet(null)}
            onPlan={preview ? startSession : undefined}
          />
        )}
        {sheet === "origin" && (
          <OriginSheet
            origin={origin}
            locating={locating}
            error={locationError}
            onLocate={locate}
            onPick={pickOrigin}
            onClear={() => {
              setOrigin(null);
              // 出発地がないと距離で絞れないため、条件も一緒に外す
              setApplied((f) => ({ ...f, distanceKm: null }));
              setSheet(null);
            }}
            onClose={() => setSheet(null)}
          />
        )}
        {sheet === "filter" && (
          <FilterSheet
            value={filters}
            located={origin !== null}
            onChange={setFilters}
            onApply={() => {
              setApplied(filters);
              setSheet(null);
            }}
            onReset={() => {
              resetFilters();
              setSheet(null);
            }}
            onClose={() => setSheet(null)}
          />
        )}
        {sheet === "hub" && (
          <HubSheet
            onSession={startSession}
            onSpot={startSpot}
            onClose={() => setSheet(null)}
          />
        )}
        {sheet === "session" && (
          <SessionForm
            presetSpot={spotId ?? undefined}
            onDone={() => {
              setSheet(null);
              setTab("plans");
            }}
            onClose={() => setSheet(null)}
          />
        )}
        {sheet === "spotForm" && (
          <SpotForm onDone={() => setSheet(null)} onClose={() => setSheet(null)} />
        )}
        {sheet === "login" && (
          <LoginWall
            onLogin={() => {
              setSession("user");
              setSheet(pending === "premium" ? "premium" : "session");
            }}
            onClose={() => setSheet(null)}
          />
        )}
        {sheet === "premium" && (
          <PremiumSheet
            session={session}
            onLogin={() => setSheet("login")}
            onUpgrade={() => {
              setSession("plus");
              setSheet("spotForm");
            }}
            onClose={() => setSheet(null)}
          />
        )}
      </div>

      <nav className="tabs" aria-label="メインタブ">
        <button className={tab === "map" ? "tab active" : "tab"} onClick={() => goTab("map")}>
          <span className="glyph">◈</span>探す
        </button>
        {preview && (
          <>
            <button
              className={tab === "plans" ? "tab active" : "tab"}
              onClick={() => goTab("plans")}
            >
              <span className="glyph">◎</span>募集
            </button>
            <button className="tab create" onClick={() => setSheet("hub")} aria-label="作成">
              ＋
            </button>
          </>
        )}
        <button className={tab === "favs" ? "tab active" : "tab"} onClick={() => goTab("favs")}>
          <span className="glyph">♡</span>お気に入り
        </button>
        <button className={tab === "menu" ? "tab active" : "tab"} onClick={() => goTab("menu")}>
          <span className="glyph">☰</span>{preview ? "メニュー" : "案内"}
        </button>
      </nav>
    </div>
  );
}
