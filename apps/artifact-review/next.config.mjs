import { privacyHeaders } from './lib/http.mjs'

export default {
  poweredByHeader: false,
  async headers() {
    const headers = Object.entries(privacyHeaders).map(([key, value]) => ({ key, value }))
    return [{ source: '/r/:path*', headers }, { source: '/api/:path*', headers }]
  },
}
