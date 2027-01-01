/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    // リポジトリ直下の package-lock.json と区別し、web/ をルートにする
    root: import.meta.dirname,
  },
};

export default nextConfig;
