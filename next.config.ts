/** @type {import('next').NextConfig} */
const nextConfig = {
  // การใช้ Rewrites เป็นวิธีมาตรฐานในการทำ Proxy ใน Next.js
  async rewrites() {
    return [
      {
        // Path ที่ Client-side จะเรียกใช้ (Same-Origin)
        source: '/api/kku-signin',
        // Destination คือ URL ของ API ภายนอกจริง (Server-side จะจัดการการเรียกนี้)
        destination: 'https://cis.kku.ac.th/api/classroom/signin',
      },
      {
        source: '/api/classroom/status',
        destination: 'https://cis.kku.ac.th/api/classroom/status',
      },
      {
        source: '/api/classroom/class/:path*',
        destination: 'https://cis.kku.ac.th/api/classroom/class/:path*',
      },
      {
        source: '/api/classroom/like',
        destination: 'https://cis.kku.ac.th/api/classroom/like',
      },
      {
        source: '/api/classroom/comment',
        destination: 'https://cis.kku.ac.th/api/classroom/comment',
      },
    ]
  },
};

module.exports = nextConfig;