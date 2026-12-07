import type { NextConfig } from 'next';

const isProd = process.env.NODE_ENV === 'production';

const cspHeader = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${isProd ? '' : "'unsafe-eval' "}https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' blob: data: https: http:",
  "media-src 'self' blob: data: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "frame-src 'self' https://www.youtube.com https://youtube.com https://www.youtube-nocookie.com https://youtube-nocookie.com https://player.vimeo.com https://www.loom.com https://loom.com https://www.facebook.com https://web.facebook.com https://www.google.com https://maps.google.com https://drive.google.com https://docs.google.com https://www.canva.com https://canva.com https://www.figma.com https://embed.figma.com https://sketchfab.com https://www.sketchfab.com https://app.powerbi.com https://forms.office.com https://forms.microsoft.com https://onedrive.live.com",
  `connect-src 'self' https://*.supabase.co https://*.googletagmanager.com https://*.google-analytics.com https://www.google-analytics.com https://analytics.google.com https://stats.g.doubleclick.net https://www.google.com${isProd ? '' : ' ws: wss:'}`,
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
    ],
  },
  async redirects() {
    return [
      {
        source: '/cms/images/:path*',
        destination: '/images/:path*',
        permanent: false,
      },
      // 1. Single-hop legacy Vietnamese prefix with .html -> modern English routes
      {
        source: '/san-pham/:path*.html',
        destination: '/products/:path*',
        permanent: true,
      },
      {
        source: '/san-pham/:path*',
        destination: '/products/:path*',
        permanent: true,
      },
      {
        source: '/tin-tuc/:path*.html',
        destination: '/news/:path*',
        permanent: true,
      },
      {
        source: '/tin-tuc/:path*',
        destination: '/news/:path*',
        permanent: true,
      },
      {
        source: '/dich-vu/:path*.html',
        destination: '/services/:path*',
        permanent: true,
      },
      {
        source: '/dich-vu/:path*',
        destination: '/services/:path*',
        permanent: true,
      },
      {
        source: '/du-an/:path*.html',
        destination: '/projects/:path*',
        permanent: true,
      },
      {
        source: '/du-an/:path*',
        destination: '/projects/:path*',
        permanent: true,
      },
      {
        source: '/su-kien/:path*.html',
        destination: '/events/:path*',
        permanent: true,
      },
      {
        source: '/su-kien/:path*',
        destination: '/events/:path*',
        permanent: true,
      },
      // 2. Canonical permanent redirects (true HTTP 308 before App Router streaming)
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
      // 3. Generic .html stripping for root and other routes
      {
        source: '/:path*.html',
        destination: '/:path*',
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
