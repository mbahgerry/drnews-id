// Helper server-only untuk memanggil Google Gemini REST API.
// Jangan pernah impor file ini dari Client Component karena GEMINI_API_KEY bersifat rahasia.

const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash'

type GeminiCandidate = {
  content?: {
    parts?: Array<{text?: string}>
  }
}

export type AiInlineImage = {
  mimeType: string
  base64: string
}

export async function callGemini(
  system: string,
  userMessage: string,
  maxTokens = 1024,
  image?: AiInlineImage,
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum diisi di .env.local / .env.production')
  }

  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`

  const parts: Array<Record<string, unknown>> = []
  if (image) {
    parts.push({
      inlineData: {
        mimeType: image.mimeType,
        data: image.base64,
      },
    })
  }
  parts.push({text: userMessage})

  const res = await fetch(url, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({
      systemInstruction: {
        parts: [{text: system}],
      },
      contents: [
        {
          role: 'user',
          parts,
        },
      ],
      generationConfig: {
        maxOutputTokens: maxTokens,
        temperature: 0.4,
      },
    }),
  })

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Gemini API error (${res.status}): ${errText}`)
  }

  const data = await res.json()
  const candidates: GeminiCandidate[] = data.candidates || []
  const text = candidates[0]?.content?.parts?.map((p) => p.text || '').join('') || ''
  return text.trim()
}
