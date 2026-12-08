import { withPayload } from '@payloadcms/next/withPayload'

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  turbopack: {},
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ['sharp', 'pg'],
}

export default withPayload(nextConfig)
