/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true, // Forces Next.js to ignore typos
  },
  eslint: {
    ignoreDuringBuilds: true, // Forces Next.js to ignore linting rules
  },
}

module.exports = nextConfig