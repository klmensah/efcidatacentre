import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // ✅ Enable Firebase-friendly output
  output: 'standalone',

  // ✅ Keep your safety build overrides
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },

  // ✅ Handle images from both remote + local (public/) sources
  images: {
    unoptimized: true, // Ensures Firebase Hosting serves images from /public
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },

  // ✅ Ensure correct base path handling on Firebase
  reactStrictMode: true,
  trailingSlash: false,
};

export default nextConfig;
