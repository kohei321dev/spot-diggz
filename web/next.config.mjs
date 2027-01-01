/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // 他サイトへの埋め込みを禁止する
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          // OpenStreetMap のタイル利用条件で参照元が必要なため、origin だけは送る
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=()" },
        ],
      },
    ];
  },
  turbopack: {
    // リポジトリ直下の package-lock.json と区別し、web/ をルートにする
    root: import.meta.dirname,
  },
};

export default nextConfig;
