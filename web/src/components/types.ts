export type Session = "guest" | "user" | "plus";
export type Tab = "map" | "plans" | "favs" | "menu";

export interface Filters {
  prefecture: string | null;
  /** 現在地を取得したときだけ使う。null は距離で絞らない */
  distanceKm: number | null;
  indoorOnly: boolean;
  beginnerOk: boolean;
  favOnly: boolean;
}

export const defaultFilters: Filters = {
  prefecture: null,
  distanceKm: null,
  indoorOnly: false,
  beginnerOk: false,
  favOnly: false,
};
