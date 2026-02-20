/** @type {import('next').NextConfig} */
const nextConfig = {
  // Necessário para build Docker otimizado
  output: 'standalone',
  eslint: {
    ignoreDuringBuilds: false,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  transpilePackages: ['sonner'],
}

export default nextConfig
