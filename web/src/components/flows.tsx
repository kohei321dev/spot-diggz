"use client";

import { useState } from "react";
import { planCategories } from "@/data/preview";
import { spots } from "@/data/spots";
import { Scrim } from "./sheets";

function Success({
  title,
  message,
  onView,
  onClose,
}: {
  title: string;
  message: string;
  onView: string;
  onClose: () => void;
}) {
  return (
    <>
      <Scrim onClose={onClose} />
      <div className="sheet" role="dialog" aria-label="完了">
        <div className="grip" />
        <div className="success">
          <p className="t">{title}</p>
          <p className="d">{message}</p>
        </div>
        <div className="btn-row col">
          <button className="btn primary" onClick={onClose}>
            {onView}
          </button>
          <button className="btn ghost" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </>
  );
}

/* セッション募集フォーム（単一画面の短冊入力） */
export function SessionForm({
  presetSpot,
  onDone,
  onClose,
}: {
  presetSpot?: string;
  onDone: () => void;
  onClose: () => void;
}) {
  const [category, setCategory] = useState("流す");
  const [title, setTitle] = useState("");
  const [when, setWhen] = useState("today");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <Success
        title="募集を公開しました！"
        message="いいセッションは、誘いから始まる。"
        onView="募集を見る"
        onClose={onDone}
      />
    );
  }

  return (
    <>
      <Scrim onClose={onClose} />
      <div className="sheet" role="dialog" aria-label="セッション募集の作成">
        <div className="grip" />
        <h2>今日は何したい？</h2>
        <p className="sub">いい出会いは、誘いから始まる</p>
        <div className="field">
          <label>カテゴリ</label>
          <div className="chips">
            {planCategories.map((c) => (
              <button
                key={c}
                className={category === c ? "chip on" : "chip"}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label>
            タイトル<span className="req">必須</span>
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例：仕事終わりにフラット練習"
            maxLength={30}
          />
        </div>
        <div className="field">
          <label>いつ行く？</label>
          <div className="chips">
            <button
              className={when === "today" ? "chip on" : "chip"}
              onClick={() => setWhen("today")}
            >
              今日
            </button>
            <button
              className={when === "weekend" ? "chip on" : "chip"}
              onClick={() => setWhen("weekend")}
            >
              今週末
            </button>
            <button
              className={when === "later" ? "chip on" : "chip"}
              onClick={() => setWhen("later")}
            >
              日時を決める
            </button>
          </div>
        </div>
        <div className="field">
          <label>
            場所<span className="req">必須</span>
          </label>
          <select defaultValue={presetSpot ?? spots[0].id}>
            {spots.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>
            メモ<span className="opt">任意</span>
          </label>
          <textarea placeholder="例：ゆるめ・現地集合・雨天中止" />
        </div>
        {error && <p className="kv">{error}</p>}
        <div className="btn-row">
          <button className="btn ghost" onClick={onClose}>
            やめる
          </button>
          <button
            className="btn primary"
            onClick={() => {
              if (!title.trim()) {
                setError("タイトルを入力してください");
                return;
              }
              setDone(true);
            }}
          >
            公開する
          </button>
        </div>
      </div>
    </>
  );
}

const spotTypes = ["パーク", "ストリート", "フラット広場", "ボウル", "その他"];
const descHint: Record<string, string> = {
  パーク: "例：混み具合、セクション、初心者向けの時間は？",
  ストリート: "例：路面、人通り、注意点は？",
  フラット広場: "例：広さ、路面の状態、夜間照明は？",
  ボウル: "例：深さ、混み具合、ローカルの雰囲気は？",
  その他: "例：雰囲気、行くのにいい時間は？",
};

/* スポット提案フォーム（会員限定） */
export function SpotForm({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [type, setType] = useState("パーク");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <Success
        title="マップに新しい発見が加わった！"
        message="今月の残り提案枠：2件"
        onView="提案を見る"
        onClose={onDone}
      />
    );
  }

  return (
    <>
      <Scrim onClose={onClose} />
      <div className="sheet" role="dialog" aria-label="スポットの提案">
        <div className="grip" />
        <h2>いい場所は、見つけられるべき</h2>
        <p className="sub">今月の提案枠：残り3件</p>
        <div className="field">
          <label>
            場所の名前<span className="req">必須</span>
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例：中之島フラット広場"
          />
        </div>
        <div className="field">
          <label>種類</label>
          <div className="chips">
            {spotTypes.map((t) => (
              <button
                key={t}
                className={type === t ? "chip on" : "chip"}
                onClick={() => setType(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label>この場所を説明して</label>
          <textarea placeholder={descHint[type]} />
        </div>
        <div className="field">
          <label>
            位置<span className="req">必須</span>
          </label>
          <input placeholder="住所を入力、またはマップで選ぶ" />
          <p className="hint">モックのため住所確定は省略しています</p>
        </div>
        {error && <p className="kv">{error}</p>}
        <div className="btn-row">
          <button className="btn ghost" onClick={onClose}>
            やめる
          </button>
          <button
            className="btn primary"
            onClick={() => {
              if (!name.trim()) {
                setError("場所の名前を入力してください");
                return;
              }
              setDone(true);
            }}
          >
            マップに提案
          </button>
        </div>
      </div>
    </>
  );
}
