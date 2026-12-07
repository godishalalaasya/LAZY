/**
 * Shared HTTP helpers for the Edge Functions.
 *
 * Every function must answer CORS preflight requests because the browser calls
 * it from a different origin (localhost or Vercel). Errors are always returned
 * as `{ "error": "friendly message" }` so the frontend can display them.
 */

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

/** A predictable error with a safe message and an HTTP status. */
export class HttpError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

/** Answer `OPTIONS` preflight, or return `null` for normal requests. */
export function handleOptions(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  return null
}

/**
 * Convert any thrown value into a JSON response.
 * Unexpected errors are logged on the server, but the student only sees a
 * friendly message — never a stack trace or the API key.
 */
export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return jsonResponse({ error: error.message }, error.status)
  }

  console.error('Unexpected Edge Function error:', error)
  return jsonResponse(
    { error: 'Something went wrong while talking to the tutor. Please try again.' },
    500,
  )
}
