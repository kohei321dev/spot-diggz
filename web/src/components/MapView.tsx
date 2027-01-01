"use client";

import { useEffect, useRef, useState } from "react";
import type { Spot } from "@/data/spots";
import type { Position } from "@/lib/geo";

interface Props {
  spots: Spot[];
  activeId: string | null;
  position: Position | null;
  onSelect: (id: string) => void;
}

// globals.css の2カラム切替条件と揃える
const isWide = () =>
  window.matchMedia("(min-width: 720px), (min-width: 560px) and (max-height: 500px)").matches;

// Leaflet は CSS と window 依存のためクライアントでのみ初期化する。
export default function MapView({ spots, activeId, position, onSelect }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;
  const [ready, setReady] = useState<{
    L: typeof import("leaflet");
    map: import("leaflet").Map;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | null = null;
    let observer: ResizeObserver | null = null;

    (async () => {
      const L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !ref.current) return;

      map = L.map(ref.current, { zoomControl: false });
      L.control.zoom({ position: "topright" }).addTo(map);
      map.setView([34.6724, 135.4966], 9);
      // キー不要の OSM 標準タイルを CSS でダーク化する。公開前に提供元と利用条件を決める
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      // 端末の回転やウィンドウ幅の変更に地図を追従させる
      const current = map;
      observer = new ResizeObserver(() => current.invalidateSize());
      observer.observe(ref.current);
      setReady({ L, map });
    })();

    return () => {
      cancelled = true;
      observer?.disconnect();
      map?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 絞り込み結果にピンを合わせる
  useEffect(() => {
    if (!ready) return;
    const { L, map } = ready;
    const layer = L.layerGroup().addTo(map);
    for (const s of spots) {
      const icon = L.divIcon({
        className: "pin-wrap",
        html: `<span class="pin" data-id="${s.id}"></span>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });
      L.marker([s.lat, s.lng], { icon, title: s.name, alt: s.name })
        .on("click", () => selectRef.current(s.id))
        .addTo(layer);
    }
    // 画面幅ごとに地図の大きさが違うため、表示中の全ピンが収まる範囲に合わせる。
    // 狭い画面では上下に重なる検索欄とカードの分だけ余白を取る。
    if (spots.length) {
      const overlaid = !isWide();
      map.fitBounds(L.latLngBounds(spots.map((s) => [s.lat, s.lng])), {
        paddingTopLeft: [32, overlaid ? 80 : 32],
        paddingBottomRight: [32, overlaid ? 190 : 32],
        maxZoom: 13,
      });
    }
    return () => {
      layer.remove();
    };
  }, [ready, spots]);

  useEffect(() => {
    if (!ready || !position) return;
    const marker = ready.L.circleMarker([position.lat, position.lng], {
      radius: 8,
      color: "#fff",
      weight: 3,
      fillColor: "#3b9dff",
      fillOpacity: 1,
      interactive: false,
    }).addTo(ready.map);
    return () => {
      marker.remove();
    };
  }, [ready, position]);

  useEffect(() => {
    ref.current?.querySelectorAll<HTMLElement>(".pin").forEach((el) => {
      el.classList.toggle("active", el.dataset.id === activeId);
    });
  }, [ready, spots, activeId]);

  // 選んだピンを、詳細パネルに隠れていない範囲の中央へ動かす
  useEffect(() => {
    const spot = spots.find((s) => s.id === activeId);
    const sheet = document.querySelector(".sheet.spot");
    if (!ready || !spot || !sheet || !ref.current) return;
    const area = ref.current.getBoundingClientRect();
    const cover = sheet.getBoundingClientRect();
    const wide = isWide();
    const left = wide ? Math.max(0, cover.right - area.left) : 0;
    const top = wide ? 0 : 70;
    const bottom = wide ? area.height : Math.max(top, cover.top - area.top);
    const pin = ready.map.latLngToContainerPoint([spot.lat, spot.lng]);
    ready.map.panBy([pin.x - (left + area.width) / 2, pin.y - (top + bottom) / 2]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, activeId]);

  return <div ref={ref} className="map" aria-label="スポットマップ" />;
}
