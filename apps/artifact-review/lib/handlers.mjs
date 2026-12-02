import { createReviewHandlers } from './http.mjs'
import { runtime } from './runtime.mjs'

export const handlers = createReviewHandlers(runtime)
