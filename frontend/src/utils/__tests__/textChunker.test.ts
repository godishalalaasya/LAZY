import { describe, expect, it } from 'vitest'
import {
  CHUNK_MAX_CHARS,
  CHUNK_OVERLAP_CHARS,
  chunkPages,
  groupChunksIntoPages,
  normalizePageText,
} from '../textChunker'

/** Tests for the page text chunker used by document uploads (Phase 12). */

describe('normalizePageText', () => {
  it('normalises line endings, non-breaking spaces and repeated whitespace', () => {
    const messy = '  Hello\u00a0  world\r\n\r\n\r\n\r\nSecond   line\t\tend  '
    expect(normalizePageText(messy)).toBe('Hello world\n\nSecond line end')
  })

  it('trims spaces around lines and keeps single paragraph breaks', () => {
    expect(normalizePageText('  a  \n  b  \n\n\n\n  c  ')).toBe('a\nb\n\nc')
  })

  it('returns an empty string for whitespace-only text', () => {
    expect(normalizePageText('   \n\t\r\n  ')).toBe('')
  })
})

describe('chunkPages', () => {
  it('skips pages with no readable text and keeps page numbers', () => {
    const chunks = chunkPages([
      { pageNumber: 1, text: '   ' },
      { pageNumber: 2, text: 'Page two text.' },
      { pageNumber: 3, text: '' },
    ])

    expect(chunks).toEqual([
      { pageNumber: 2, chunkIndex: 0, content: 'Page two text.' },
    ])
  })

  it('does not split a short page', () => {
    const chunks = chunkPages([
      { pageNumber: 1, text: 'A short sentence about fractions.' },
    ])
    expect(chunks).toHaveLength(1)
    expect(chunks[0]).toMatchObject({
      pageNumber: 1,
      chunkIndex: 0,
      content: 'A short sentence about fractions.',
    })
  })

  it('keeps every chunk within the maximum length', () => {
    const text = Array.from({ length: 80 }, (_, index) => `Sentence number ${index} is here.`).join(
      ' ',
    )
    const chunks = chunkPages([{ pageNumber: 1, text }])

    expect(chunks.length).toBeGreaterThan(1)
    for (const chunk of chunks) {
      expect(chunk.content.length).toBeLessThanOrEqual(CHUNK_MAX_CHARS)
      expect(chunk.content.length).toBeGreaterThan(0)
    }
    // chunkIndex values are sequential from 0 on each page.
    expect(chunks.map((chunk) => chunk.chunkIndex)).toEqual(
      chunks.map((_, index) => index),
    )
  })

  it('prefers a sentence break near the end of the window over a word break', () => {
    // "word " * 170 fills 850 characters, so the sentence end sits just
    // before the 900-character limit and is chosen as the break point.
    const text = `${'word '.repeat(170)}End of sentence. ${'tail '.repeat(100)}`
    const chunks = chunkPages([{ pageNumber: 1, text }])

    expect(chunks.length).toBeGreaterThan(1)
    expect(chunks[0].content.endsWith('.')).toBe(true)
  })

  it('falls back to a hard cut when there is no whitespace at all', () => {
    const text = 'x'.repeat(CHUNK_MAX_CHARS * 3)
    const chunks = chunkPages([{ pageNumber: 1, text }])

    // Each next chunk starts 120 characters before the previous break, so
    // three max-length chunks need four pieces to cover the tail.
    expect(chunks).toHaveLength(4)
    expect(chunks[0].content.length).toBe(CHUNK_MAX_CHARS)
    expect(chunks[0].content.length).toBeLessThanOrEqual(CHUNK_MAX_CHARS)
  })

  it('overlaps consecutive chunks so ideas across the boundary are kept', () => {
    const text = Array.from({ length: 250 }, (_, index) => `word${index}`).join(' ')
    const chunks = chunkPages([{ pageNumber: 1, text }])

    expect(chunks.length).toBeGreaterThan(1)
    for (let index = 1; index < chunks.length; index += 1) {
      const previousEnd = chunks[index - 1].content.slice(-CHUNK_OVERLAP_CHARS)
      const currentStart = chunks[index].content.slice(0, CHUNK_OVERLAP_CHARS)
      // The overlap is trimmed at both edges, so look for a shared fragment.
      const previousWords = previousEnd.trim().split(' ')
      const currentWords = currentStart.trim().split(' ')
      const shared = previousWords.filter((word) => currentWords.includes(word))
      expect(shared.length).toBeGreaterThan(0)
    }
  })

  it('restarts chunk indexes for each page', () => {
    const longText = 'Sentence. '.repeat(200)
    const chunks = chunkPages([
      { pageNumber: 1, text: longText },
      { pageNumber: 2, text: longText },
    ])

    const pageOne = chunks.filter((chunk) => chunk.pageNumber === 1)
    const pageTwo = chunks.filter((chunk) => chunk.pageNumber === 2)
    expect(pageOne[0].chunkIndex).toBe(0)
    expect(pageTwo[0].chunkIndex).toBe(0)
    expect(pageTwo.length).toBe(pageOne.length)
  })
})

describe('groupChunksIntoPages', () => {
  it('rebuilds pages in page order with de-duplicated overlap', () => {
    const chunks = chunkPages([
      { pageNumber: 1, text: 'Page one text.' },
      { pageNumber: 2, text: 'Page two text.' },
    ])
    // Supply them out of order to prove sorting works.
    const pages = groupChunksIntoPages([...chunks].reverse())

    expect(pages).toEqual([
      { pageNumber: 1, text: 'Page one text.' },
      { pageNumber: 2, text: 'Page two text.' },
    ])
  })

  it('reconstructs a long page without repeating the overlap', () => {
    const text = Array.from({ length: 50 }, (_, index) => `Sentence number ${index} has words.`).join(
      ' ',
    )
    const chunks = chunkPages([{ pageNumber: 1, text }])
    expect(chunks.length).toBeGreaterThan(1)

    const [page] = groupChunksIntoPages(chunks)
    expect(normalizePageText(page.text)).toBe(normalizePageText(text))
  })

  it('sorts chunks by chunkIndex even when the input is shuffled', () => {
    const pages = groupChunksIntoPages([
      { pageNumber: 1, chunkIndex: 1, content: 'Second part.' },
      { pageNumber: 1, chunkIndex: 0, content: 'First part.' },
    ])

    expect(pages).toEqual([
      { pageNumber: 1, text: 'First part.\n\nSecond part.' },
    ])
  })

  it('joins non-overlapping chunks with a paragraph break', () => {
    const pages = groupChunksIntoPages([
      { pageNumber: 1, chunkIndex: 0, content: 'Alpha beta gamma.' },
      { pageNumber: 1, chunkIndex: 1, content: 'Delta epsilon zeta.' },
    ])

    expect(pages[0].text).toBe('Alpha beta gamma.\n\nDelta epsilon zeta.')
  })

  it('drops empty chunks and returns an empty list for no chunks', () => {
    expect(groupChunksIntoPages([])).toEqual([])
    expect(
      groupChunksIntoPages([{ pageNumber: 1, chunkIndex: 0, content: '   ' }]),
    ).toEqual([])
  })
})
