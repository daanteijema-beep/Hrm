import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Include .md skill files in the serverless bundle
  outputFileTracingIncludes: {
    '/api/**': ['./src/skills/**/*.md'],
  },
}

export default nextConfig
