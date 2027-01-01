import path from "node:path";
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Chọn ảnh từ máy ảnh qua ô chọn file không cần quyền camera
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  // Gói gọn máy chủ và thư viện cần thiết vào .next/standalone để đóng Docker
  output: "standalone",
  poweredByHeader: false,
  // Backend chờ AI đọc đơn tối đa 30 giây, nên proxy phải chờ lâu hơn mức mặc định 30 giây
  experimental: { proxyTimeout: 45_000 },
  turbopack: { root: path.resolve(__dirname) },
  images: {
    // Trình duyệt mới nhận AVIF, còn lại nhận WebP, đúng cỡ màn hình
    formats: ["image/avif", "image/webp"],
    // Chỉ tối ưu ảnh do khâu build tạo ra
    localPatterns: [{ pathname: "/_next/static/media/**", search: "" }],
  },
  // Trình duyệt chỉ gọi cùng địa chỉ với web. Giá trị được chốt khi build, nên Docker truyền qua build arg.
  rewrites: async () => [
    {
      source: "/api/v1/:path*",
      destination: `${process.env.BACKEND_URL ?? "http://localhost:8080"}/api/v1/:path*`,
    },
  ],
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
};

export default nextConfig;
