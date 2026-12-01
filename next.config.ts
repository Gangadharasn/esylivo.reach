import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The mock interview uses the microphone; nothing uses the camera or location.
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // pdfkit loads its font metrics from its own package folder at runtime.
  serverExternalPackages: ["pdfkit", "unpdf"],
  outputFileTracingIncludes: { "/**": ["./assets/fonts/**"] },
  images: { remotePatterns: [{ protocol: "https", hostname: "lh3.googleusercontent.com" }] },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The Resume page previews the PDF in a frame on our own pages; other sites still can't frame it.
      { source: "/api/jobs/:id/resume", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }] },
    ];
  },
};

export default nextConfig;
