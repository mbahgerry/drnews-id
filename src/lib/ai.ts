import {callClaude} from './anthropic'
import {callGemini} from './gemini'

export type AiProvider = 'gemini' | 'anthropic' | 'auto'

function resolveProvider(preferred?: string): 'gemini' | 'anthropic' {
  const normalized = (preferred || process.env.AI_PROVIDER || 'auto').toLowerCase()

  if (normalized === 'gemini') return 'gemini'
  if (normalized === 'anthropic' || normalized === 'claude') return 'anthropic'

  // Mode otomatis: pilih provider yang API key-nya sudah tersedia.
  if (process.env.GEMINI_API_KEY) return 'gemini'
  if (process.env.ANTHROPIC_API_KEY) return 'anthropic'

  throw new Error(
    'Belum ada API key AI yang diisi. Tambahkan GEMINI_API_KEY atau ANTHROPIC_API_KEY di .env.local / .env.production.',
  )
}

export async function callAI(
  system: string,
  userMessage: string,
  maxTokens = 1024,
  preferredProvider?: string,
): Promise<{text: string; provider: 'gemini' | 'anthropic'}> {
  const provider = resolveProvider(preferredProvider)
  const text =
    provider === 'gemini'
      ? await callGemini(system, userMessage, maxTokens)
      : await callClaude(system, userMessage, maxTokens)

  return {text, provider}
}
