import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // OG 이미지(Satori)용 Pretendard TTF를 서버리스 번들에 포함
  outputFileTracingIncludes: {
    "/**/opengraph-image": ["./node_modules/pretendard/dist/public/static/alternative/*.ttf"],
    "/api/party-card": ["./node_modules/pretendard/dist/public/static/alternative/*.ttf"],
  },
  experimental: {
    // /admin/import-export JSON 일괄 임포트 페이로드 (기본 1MB)
    serverActions: { bodySizeLimit: "10mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
