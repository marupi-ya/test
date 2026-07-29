import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 開発時に 127.0.0.1 からのアクセス（E2E テストなど）を許可する
  allowedDevOrigins: ["127.0.0.1", "localhost"],
};

export default nextConfig;
