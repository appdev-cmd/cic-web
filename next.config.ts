import type { NextConfig } from 'next';

const isProd = process.env.NODE_ENV === 'production';

const cspHeader = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${isProd ? '' : "'unsafe-eval' "}https://www.googletagmanager.com https://erp.cic.com.vn https://erp2.cic.com.vn https://chat.cic.com.vn`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' blob: data: https: http:",
  "media-src 'self' blob: data: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "frame-src 'self' https://www.youtube.com https://youtube.com https://www.youtube-nocookie.com https://youtube-nocookie.com https://player.vimeo.com https://www.loom.com https://loom.com https://www.facebook.com https://web.facebook.com https://www.google.com https://maps.google.com https://drive.google.com https://docs.google.com https://www.canva.com https://canva.com https://www.figma.com https://embed.figma.com https://sketchfab.com https://www.sketchfab.com https://app.powerbi.com https://forms.office.com https://forms.microsoft.com https://onedrive.live.com https://chat.cic.com.vn",
  "worker-src 'self' blob:",
  `connect-src 'self' https://*.supabase.co https://*.googletagmanager.com https://*.google-analytics.com https://www.google-analytics.com https://analytics.google.com https://stats.g.doubleclick.net https://www.google.com https://erp.cic.com.vn https://erp2.cic.com.vn https://chat.cic.com.vn${isProd ? '' : ' ws: wss:'}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  devIndicators: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'www.cic.com.vn' },
      { protocol: 'https', hostname: 'cic.com.vn' },
      { protocol: 'https', hostname: 'web.cic.com.vn' },
      { protocol: 'https', hostname: 'erp.cic.com.vn' },
    ],
  },
  async redirects() {
    return [
      {
        source: '/cms/images/:path*',
        destination: '/images/:path*',
        permanent: false,
      },
      // Canonical permanent redirects (legacy .html and dynamic IDs are handled in src/proxy.ts as single-hop 301)
      {
        source: '/about',
        destination: '/gioi-thieu',
        permanent: true,
      },
      {
        source: '/lien-he',
        destination: '/contact',
        permanent: true,
      },
      {
        source: '/tu-van',
        destination: '/consultation',
        permanent: true,
      },
      {
        source: '/en/gioi-thieu',
        destination: '/en/about',
        permanent: true,
      },
      {
        source: '/en/gioi-thieu/co-cau-to-chuc',
        destination: '/en/about?tab=structure',
        permanent: true,
      },
      {
        source: '/en/gioi-thieu/nang-luc-kinh-nghiem',
        destination: '/en/about?tab=experience',
        permanent: true,
      },
      {
        source: '/en/lien-he',
        destination: '/en/contact',
        permanent: true,
      },
      {
        source: '/en/tu-van',
        destination: '/en/consultation',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: cspHeader },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
  experimental: {
    serverActions: { bodySizeLimit: '105mb' },
    optimizePackageImports: ['lucide-react', 'recharts', 'motion'],
  },
};

export default nextConfig;
