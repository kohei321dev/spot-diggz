// 試作画面（NEXT_PUBLIC_PREVIEW=1）だけで使うダミーデータ。実在の募集ではない。

export interface Plan {
  id: string;
  title: string;
  category: string;
  spotName: string;
  when: string;
  members: string;
  level: string;
}

export const plans: Plan[] = [
  {
    id: "P1",
    title: "仕事終わりにフラット練習",
    category: "フラット",
    spotName: "SPOTAKA Skateboard Park",
    when: "今日 19:00〜",
    members: "3/6人",
    level: "初級歓迎",
  },
  {
    id: "P2",
    title: "週末ミニラン流し会",
    category: "流す",
    spotName: "服部緑地スケートボードパーク",
    when: "土曜 10:00〜",
    members: "5/8人",
    level: "誰でも",
  },
  {
    id: "P3",
    title: "ボウル初心者講習ゆる募",
    category: "ボウル",
    spotName: "原池公園スケートボードパーク",
    when: "日曜 13:00〜",
    members: "2/4人",
    level: "初心者向け",
  },
];

export const planCategories = [
  "流す",
  "フラット",
  "ランプ",
  "ボウル",
  "ステア・レール",
  "初心者歓迎",
  "撮影",
  "その他",
];
