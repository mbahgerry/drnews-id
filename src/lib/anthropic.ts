// Helper server-only untuk memanggil Claude API. File ini TIDAK PERNAH boleh diimpor
// dari komponen Client Component atau dari Sanity Studio (yang jalan di browser) --
// karena ANTHROPIC_API_KEY di sini adalah rahasia. Semua pemanggilan AI wajib lewat
// API Route (src/app/api/ai/*), yang berjalan di server Next.js.

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages'
const MODEL = 'claude-sonnet-4-6'

type ClaudeContentBlock = {type: string; text?: string}

export async function callClaude(
  system: string,
  userMessage: string,
  maxTokens = 1024,
  image?: {mimeType: string; base64: string},
): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY belum diisi di .env.local')
  }

  const content: Array<Record<string, unknown>> = []
  if (image) {
    content.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: image.mimeType,
        data: image.base64,
      },
    })
  }
  content.push({type: 'text', text: userMessage})

  const res = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system,
      messages: [{role: 'user', content}],
    }),
  })

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Claude API error (${res.status}): ${errText}`)
  }

  const data = await res.json()
  const blocks: ClaudeContentBlock[] = data.content || []
  const textBlock = blocks.find((b) => b.type === 'text')
  return textBlock?.text || ''
}
