import { handlers } from '../../../../../lib/handlers.mjs'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request, { params }) {
  return handlers.authorize(request, (await params).token)
}
