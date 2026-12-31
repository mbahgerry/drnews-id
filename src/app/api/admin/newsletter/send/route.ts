import {NextRequest, NextResponse} from 'next/server'
import {ArticleStatus} from '@prisma/client'
import {z} from 'zod'
import {prisma} from '@/lib/prisma'
import {canPublish, getCurrentUser} from '@/lib/auth'
import {SITE_NAME, SITE_URL} from '@/lib/constants'

const sendSchema = z.object({
  subject: z.string().trim().min(3).max(160).optional(),
  limit: z.number().int().min(1).max(10).optional().default(5),
  previewOnly: z.boolean().optional().default(false),
})

function escapeHtml(text: string): string {
  return text.replace(/[<>&"']/g, (c) =>
    ({'<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;'})[c] as string,
  )
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!canPublish(user)) {
    return NextResponse.json(
      {message: 'Hanya Redaktur atau Admin yang dapat mengirim newsletter.'},
      {status: 403},
    )
  }

  let raw: unknown = {}
  try {
    raw = await req.json()
  } catch {
    raw = {}
  }

  const parsed = sendSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({message: 'Parameter pengiriman tidak valid.'}, {status: 400})
  }

  const now = new Date()
  const [articles, subscribers] = await Promise.all([
    prisma.article.findMany({
      where: {
        OR: [
          {status: ArticleStatus.PUBLISHED},
          {status: ArticleStatus.SCHEDULED, publishedAt: {lte: now}},
        ],
      },
      orderBy: {publishedAt: 'desc'},
      take: parsed.data.limit,
      select: {title: true, slug: true, excerpt: true},
    }),
    prisma.subscriber.findMany({
      orderBy: {subscribedAt: 'desc'},
      select: {email: true},
    }),
  ])

  if (articles.length === 0) {
    return NextResponse.json(
      {message: 'Belum ada artikel tayang untuk dikirim dalam digest.'},
      {status: 400},
    )
  }

  const subject =
    parsed.data.subject ||
    `Berita Pilihan ${SITE_NAME} — ${new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })}`

  const itemsHtml = articles
    .map(
      (a) => `
      <li style="margin-bottom:16px;">
        <a href="${SITE_URL}/artikel/${a.slug}" style="font-size:16px;font-weight:700;color:#0257b2;text-decoration:none;">
          ${escapeHtml(a.title)}
        </a>
        ${a.excerpt ? `<p style="margin:4px 0 0;color:#475569;font-size:14px;line-height:1.5;">${escapeHtml(a.excerpt)}</p>` : ''}
      </li>`,
    )
    .join('')

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#0f172a;">
      <h2 style="margin:0 0 8px;color:#0257b2;">${escapeHtml(SITE_NAME)}</h2>
      <p style="margin:0 0 20px;color:#64748b;font-size:14px;">Rangkuman berita pilihan redaksi hari ini:</p>
      <ul style="list-style:none;padding:0;margin:0;">${itemsHtml}</ul>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;" />
      <p style="font-size:12px;color:#94a3b8;margin:0;">
        Anda menerima email ini karena berlangganan buletin <a href="${SITE_URL}" style="color:#0257b2;">${escapeHtml(SITE_NAME)}</a>.
      </p>
    </div>`

  const text = [
    subject,
    '',
    ...articles.map((a) => `- ${a.title}\n  ${SITE_URL}/artikel/${a.slug}`),
  ].join('\n')

  const resendKey = (process.env.RESEND_API_KEY || '').trim()
  const fromEmail = (process.env.NEWSLETTER_FROM || `Redaksi ${SITE_NAME} <redaksi@dataradio.id>`).trim()

  if (parsed.data.previewOnly || !resendKey) {
    return NextResponse.json({
      configured: Boolean(resendKey),
      sent: false,
      recipientCount: subscribers.length,
      subject,
      text,
      html,
      message: resendKey
        ? 'Pratinjau digest siap dikirim.'
        : 'RESEND_API_KEY belum diatur di environment server. Pratinjau & teks digest sudah siap disalin manual.',
    })
  }

  if (subscribers.length === 0) {
    return NextResponse.json({message: 'Belum ada pelanggan newsletter.'}, {status: 400})
  }

  let sentCount = 0
  let failedCount = 0

  // Kirim per batch via BCC agar alamat email antar pelanggan tidak saling terlihat.
  const batchSize = 40
  for (let i = 0; i < subscribers.length; i += batchSize) {
    const bcc = subscribers.slice(i, i + batchSize).map((s) => s.email)
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [fromEmail],
        bcc,
        subject,
        html,
        text,
      }),
    }).catch(() => null)

    if (res && res.ok) {
      sentCount += bcc.length
    } else {
      failedCount += bcc.length
    }
  }

  return NextResponse.json({
    configured: true,
    sent: sentCount > 0,
    sentCount,
    failedCount,
    recipientCount: subscribers.length,
    subject,
    message:
      failedCount === 0
        ? `Berhasil mengirim digest ke ${sentCount} pelanggan.`
        : `Terkirim ke ${sentCount} pelanggan, gagal ${failedCount}.`,
  })
}
