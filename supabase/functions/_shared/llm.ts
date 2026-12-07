import { z, type ZodType } from 'npm:zod@4'
import { HttpError } from './http.ts'

/**
 * The only place that talks to Google Gemini.
 *
 * The provider is deliberately small and swappable: if we change AI provider
 * later, only this file changes. The API key is read from the
 * `GEMINI_API_KEY` Supabase secret and never leaves the server.
 *
 * `generateJson` also does the boring but important part:
 * - asks for JSON output,
 * - strips markdown fences,
 * - validates the result with Zod,
 * - retries once when the model returns invalid JSON.
 */

const DEFAULT_MODEL = 'gemini-2.5-flash'
const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'

interface GeminiPayload {
  candidates?: {
    content?: { parts?: { text?: string }[] }
    finishReason?: string
  }[]
  promptFeedback?: { blockReason?: string }
  error?: { message?: string; status?: string }
}

export interface GenerateJsonOptions<T> {
  system: string
  user: string
  schema: ZodType<T>
  temperature?: number
  maxOutputTokens?: number
}

export async function generateJson<T>({
  system,
  user,
  schema,
  temperature = 0.7,
  maxOutputTokens = 4096,
}: GenerateJsonOptions<T>): Promise<T> {
  const apiKey = Deno.env.get('GEMINI_API_KEY')

  if (!apiKey) {
    throw new HttpError(
      500,
      'The AI is not configured yet. Add the GEMINI_API_KEY Supabase secret, then try again.',
    )
  }

  const model = Deno.env.get('GEMINI_MODEL')?.trim() || DEFAULT_MODEL
  const schemaJson = JSON.stringify(z.toJSONSchema(schema))

  let userPrompt = `${user}

Return ONLY a JSON object that matches this JSON Schema:
${schemaJson}`

  let lastProblem = 'unknown problem'

  // Two attempts: the first normal call, then one repair attempt.
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const text = await callGemini({
      apiKey,
      model,
      system,
      user: userPrompt,
      temperature,
      maxOutputTokens,
    })

    const extracted = extractJson(text)

    if (extracted.ok) {
      const parsed = schema.safeParse(extracted.value)
      if (parsed.success) return parsed.data

      lastProblem = parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'response'}: ${issue.message}`)
        .join('; ')
    } else {
      lastProblem = extracted.error
    }

    console.warn(`Gemini JSON attempt ${attempt} failed: ${lastProblem}`)

    if (attempt === 1) {
      userPrompt = `${user}

Your previous reply could not be used (${lastProblem}). Return ONLY a valid JSON object that matches this JSON Schema:
${schemaJson}`
    }
  }

  throw new HttpError(
    502,
    'The AI returned an answer we could not read. Please try again.',
  )
}

interface GeminiCallOptions {
  apiKey: string
  model: string
  system: string
  user: string
  temperature: number
  maxOutputTokens: number
}

async function callGemini({
  apiKey,
  model,
  system,
  user,
  temperature,
  maxOutputTokens,
}: GeminiCallOptions): Promise<string> {
  const url = `${GEMINI_ENDPOINT}/${encodeURIComponent(model)}:generateContent`

  let response: Response
  try {
    // Gemini 2.5 Flash thinks before answering by default. For short JSON
    // replies that wastes tokens and time, so thinking is turned off there.
    // Pro models always think and reject a zero budget, hence the check.
    const thinkingConfig = model.startsWith('gemini-2.5-flash')
      ? { thinkingBudget: 0 }
      : undefined

    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Send the key as a header, not in the URL, so it is not logged.
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: {
          temperature,
          maxOutputTokens,
          responseMimeType: 'application/json',
          ...(thinkingConfig ? { thinkingConfig } : {}),
        },
      }),
      signal: AbortSignal.timeout(45_000),
    })
  } catch (error) {
    // `AbortSignal.timeout` throws a TimeoutError in Deno; keep AbortError too
    // so a future cancellation path still shows the friendly message.
    if (
      error instanceof DOMException &&
      (error.name === 'AbortError' || error.name === 'TimeoutError')
    ) {
      throw new HttpError(504, 'The AI took too long to answer. Please try again.')
    }
    console.error('Could not reach Gemini:', error)
    throw new HttpError(
      502,
      'Could not reach the AI service. Check your connection and try again.',
    )
  }

  const payload = (await response.json().catch(() => null)) as GeminiPayload | null

  if (!response.ok) {
    const apiMessage = payload?.error?.message ?? ''

    if (response.status === 429) {
      throw new HttpError(
        429,
        'The AI is busy right now. Wait a moment and try again.',
      )
    }

    if (response.status === 401 || response.status === 403) {
      console.error('Gemini rejected the API key:', apiMessage)
      throw new HttpError(
        500,
        'The AI key was rejected. Check the GEMINI_API_KEY secret.',
      )
    }

    if (response.status === 400) {
      console.error('Gemini rejected the request:', apiMessage)
      throw new HttpError(
        500,
        'The AI rejected the request. Check the GEMINI_MODEL secret.',
      )
    }

    console.error(`Gemini error ${response.status}:`, apiMessage)
    throw new HttpError(502, 'The AI could not answer right now. Please try again.')
  }

  if (payload?.promptFeedback?.blockReason) {
    throw new HttpError(
      422,
      'That request was blocked by the AI safety filter. Try rephrasing it.',
    )
  }

  const candidate = payload?.candidates?.[0]

  if (candidate?.finishReason === 'SAFETY') {
    throw new HttpError(
      422,
      'That request was blocked by the AI safety filter. Try rephrasing it.',
    )
  }

  const text =
    candidate?.content?.parts?.map((part) => part.text ?? '').join('') ?? ''

  if (!text.trim()) {
    throw new HttpError(502, 'The AI returned an empty reply. Please try again.')
  }

  return text
}

/** Parse JSON, tolerating markdown fences or a short preamble. */
function extractJson(
  text: string,
): { ok: true; value: unknown } | { ok: false; error: string } {
  let cleaned = text.trim()

  const fenced = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  if (fenced) cleaned = fenced[1].trim()

  try {
    return { ok: true, value: JSON.parse(cleaned) }
  } catch {
    // Fall through: some models add a sentence before the JSON.
  }

  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')

  if (start >= 0 && end > start) {
    try {
      return { ok: true, value: JSON.parse(cleaned.slice(start, end + 1)) }
    } catch {
      // Fall through to the friendly error below.
    }
  }

  return { ok: false, error: 'The reply was not valid JSON.' }
}
