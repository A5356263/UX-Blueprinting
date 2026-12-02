import { handlers } from '../../../../../../lib/handlers.mjs'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request, { params }) {
  const { token, id } = await params
  return handlers.content(request, token, id)
}

export const HEAD = GET
