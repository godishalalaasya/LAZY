import type { DocumentContext } from '../types/document'
import { passageSnippet } from './documentSources'

/**
 * Demo-mode version of a document-aware tutor reply.
 *
 * The real `send-message` function retrieves pages and writes a proper answer
 * with Gemini. Without credentials, quoting the top matching extract still lets
 * the UI show where a page reference comes from.
 */
export function buildDemoDocumentReply(
  baseReply: string,
  context: DocumentContext,
): string {
  const passage = context.passages[0]
  if (!passage) return baseReply

  return `From “${context.filename}”, page ${passage.pageNumber}: “${passageSnippet(
    passage.content,
    200,
  )}” ${baseReply}`
}
