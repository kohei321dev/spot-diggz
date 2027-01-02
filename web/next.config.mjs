/** @type {import('next').NextConfig} */
const nextConfig = {
  // サーバーを使わず、out/ の静的ファイルだけで配信する。ヘッダーは firebase.json に書く
  output: "export",
  turbopack: {
    // リポジトリ直下のファイルと区別し、web/ をルートにする
    root: import.meta.dirname,
  },
};

export default nextConfig;
