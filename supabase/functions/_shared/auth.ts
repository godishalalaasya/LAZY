import { createClient } from 'npm:@supabase/supabase-js@2'
import { HttpError } from './http.ts'

/**
 * Build a Supabase client that acts as the calling student.
 *
 * The function receives the student's access token from the frontend, so every
 * query runs under Row Level Security — it can only read the student's own
 * lessons. `getUser(token)` verifies the token is still valid.
 */
export async function createUserClient(req: Request) {
  const authorization = req.headers.get('Authorization')

  if (!authorization) {
    throw new HttpError(401, 'Please sign in to use the AI tutor.')
  }

  const url = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')

  if (!url || !anonKey) {
    throw new HttpError(500, 'Supabase environment variables are missing.')
  }

  const client = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const token = authorization.replace(/^Bearer\s+/i, '')
  const { data, error } = await client.auth.getUser(token)

  if (error || !data.user) {
    throw new HttpError(401, 'Your session has expired. Please sign in again.')
  }

  return { client, user: data.user }
}
