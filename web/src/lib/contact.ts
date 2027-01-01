// 問い合わせフォーム（Google フォーム）。
// 選択肢の文言と entry の番号はフォームと一致させる。違うと自動入力されない。
const form =
  "https://docs.google.com/forms/d/e/1FAIpQLScw2l0mdW6EIq2xjvwAXX0bK2GQsd9jMEykKCczxc2piNWg1Q/viewform";

const purpose = "entry.1166975139";

const requests = {
  fix: {
    label: "登録されている情報を修正してほしい",
    name: "entry.790678984",
    id: "entry.1439766334",
  },
  remove: {
    label: "登録されている施設を削除してほしい",
    name: "entry.1487135833",
    id: "entry.606154513",
  },
};

const prefilled = (values: Record<string, string>) =>
  `${form}?${new URLSearchParams({ usp: "pp_url", ...values })}`;

export const contactUrl = form;

export const newSpotUrl = prefilled({ [purpose]: "未登録のスケートパークを登録してほしい" });

/** 施設名と施設IDを入力済みにした依頼フォーム */
export function spotRequestUrl(kind: keyof typeof requests, spot: { id: string; name: string }) {
  const request = requests[kind];
  return prefilled({
    [purpose]: request.label,
    [request.name]: spot.name,
    [request.id]: spot.id,
  });
}
