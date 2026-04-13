/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['dxf-parser'],
  allowedDevOrigins: [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://127.0.2.2:3000',
    'http://localhost:3001',
    'http://127.0.0.1:3001',
    'http://127.0.2.2:3001',
  ],
}

module.exports = nextConfig