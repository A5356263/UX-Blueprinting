import { privacyHeaders } from './lib/http.mjs'

export default {
  poweredByHeader: false,
  async headers() {
    const headers = Object.entries(privacyHeaders).map(([key, value]) => ({ key, value }))
    const pageHeaders = [...headers, { key: 'Content-Security-Policy', value: "frame-src 'self'; object-src 'none'; base-uri 'none'" }]
    return [{ source: '/r/:path*', headers: pageHeaders }, { source: '/api/:path*', headers }]
  },
}
