'use client'

import {useEffect, useRef, useState} from 'react'
import {useEditor, EditorContent} from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import {sanitizeArticleHtml, stripHtml} from '@/lib/content'

type Mode = 'visual' | 'preview' | 'html'

function ToolbarButton({
  active,
  disabled,
  title,
  onClick,
  children,
}: {
  active?: boolean
  disabled?: boolean
  title: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={
        active
          ? 'min-w-9 min-h-9 sm:min-w-0 sm:min-h-0 px-2.5 py-1.5 rounded-md text-xs font-bold bg-brand text-white transition-colors shrink-0 cursor-pointer'
          : 'min-w-9 min-h-9 sm:min-w-0 sm:min-h-0 px-2.5 py-1.5 rounded-md text-xs font-semibold text-slate-700 hover:bg-slate-200/80 transition-colors disabled:opacity-40 shrink-0 cursor-pointer'
      }
    >
      {children}
    </button>
  )
}

export default function RichTextEditor({
  value,
  onChange,
}: {
  value: string
  onChange: (html: string) => void
}) {
  const [mode, setMode] = useState<Mode>('visual')
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [linkModalOpen, setLinkModalOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const lastHtmlRef = useRef(value)

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: {levels: [2, 3, 4]},
        link: {
          openOnClick: false,
          HTMLAttributes: {
            class: 'text-brand underline',
            rel: 'noopener noreferrer',
          },
        },
      }),
      Image.configure({
        HTMLAttributes: {
          class: 'rounded-lg max-w-full h-auto my-4',
        },
      }),
      Placeholder.configure({
        placeholder: 'Mulai tulis naskah berita di sini...',
      }),
    ],
    content: value || '',
    editorProps: {
      attributes: {
        class:
          'prose prose-slate max-w-none min-h-[280px] sm:min-h-[380px] px-3.5 sm:px-4 py-3 sm:py-3.5 text-[15px] leading-relaxed focus:outline-none',
      },
    },
    onUpdate({editor: ed}) {
      const html = ed.getHTML()
      lastHtmlRef.current = html
      onChange(html)
    },
  })

  // Sinkronkan ketika nilai berubah dari luar (misal dari mode HTML)
  useEffect(() => {
    if (!editor) return
    if (value !== lastHtmlRef.current) {
      lastHtmlRef.current = value
      editor.commands.setContent(value || '', {emitUpdate: false})
    }
  }, [value, editor])

  function switchMode(nextMode: Mode) {
    if (nextMode === 'visual' && editor) {
      if (editor.getHTML() !== value) {
        lastHtmlRef.current = value
        editor.commands.setContent(value || '', {emitUpdate: false})
      }
    }
    setMode(nextMode)
  }

  function openLinkPrompt() {
    if (!editor) return
    const existing = editor.getAttributes('link').href || ''
    setLinkUrl(existing)
    setLinkModalOpen(true)
  }

  function applyLink(e: React.FormEvent) {
    e.preventDefault()
    if (!editor) return
    const trimmed = linkUrl.trim()
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
    } else {
      const href = /^https?:\/\/|^\//i.test(trimmed) ? trimmed : `https://${trimmed}`
      editor.chain().focus().extendMarkRange('link').setLink({href}).run()
    }
    setLinkModalOpen(false)
    setLinkUrl('')
  }

  async function handleInlineImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !editor) return
    setUploadingImage(true)
    setUploadError(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload', {method: 'POST', body: fd})
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.url) {
        setUploadError(data.message || 'Gagal mengunggah gambar.')
      } else {
        editor.chain().focus().setImage({src: data.url, alt: file.name.replace(/\.[^.]+$/, '')}).run()
      }
    } catch {
      setUploadError('Tidak dapat menghubungi server saat unggah gambar.')
    } finally {
      setUploadingImage(false)
      e.target.value = ''
    }
  }

  const plainText = stripHtml(value || '')
  const wordCount = plainText ? plainText.split(/\s+/).length : 0
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200))

  return (
    <div className="rounded-xl border border-slate-300 overflow-hidden bg-white focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15 transition-all">
      {/* Bar Mode & Hitungan Kata Ringkas */}
      <div className="bg-slate-100/80 border-b border-slate-200 px-3 py-1.5 flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg bg-slate-200/90 p-0.5 text-xs font-semibold shrink-0">
          {(['visual', 'preview', 'html'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={
                mode === m
                  ? 'px-2.5 py-1 rounded-md bg-white text-ink shadow-2xs cursor-pointer'
                  : 'px-2.5 py-1 rounded-md text-slate-600 hover:text-ink cursor-pointer'
              }
            >
              {m === 'visual' ? 'Visual' : m === 'preview' ? 'Pratinjau' : 'HTML'}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-slate-500 whitespace-nowrap">
          <strong>{wordCount.toLocaleString('id-ID')}</strong> kata · {readingMinutes} mnt
        </span>
      </div>

      {/* Toolbar Format 1 Baris Geser Horizontal di HP (tidak lagi bertumpuk 4 baris) */}
      {mode === 'visual' && editor && (
        <div className="bg-slate-50 border-b border-slate-200 px-2.5 py-1.5 flex flex-nowrap sm:flex-wrap items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <ToolbarButton
            title="Tebal (Ctrl+B)"
            active={editor.isActive('bold')}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            B
          </ToolbarButton>
          <ToolbarButton
            title="Miring (Ctrl+I)"
            active={editor.isActive('italic')}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <span className="italic">I</span>
          </ToolbarButton>
          <ToolbarButton
            title="Garis Bawah (Ctrl+U)"
            active={editor.isActive('underline')}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          >
            <span className="underline">U</span>
          </ToolbarButton>

          <span className="w-px h-5 bg-slate-300 mx-0.5 shrink-0" aria-hidden="true" />

          <ToolbarButton
            title="Subjudul H2"
            active={editor.isActive('heading', {level: 2})}
            onClick={() => editor.chain().focus().toggleHeading({level: 2}).run()}
          >
            H2
          </ToolbarButton>
          <ToolbarButton
            title="Subjudul H3"
            active={editor.isActive('heading', {level: 3})}
            onClick={() => editor.chain().focus().toggleHeading({level: 3}).run()}
          >
            H3
          </ToolbarButton>

          <span className="w-px h-5 bg-slate-300 mx-0.5 shrink-0" aria-hidden="true" />

          <ToolbarButton
            title="Daftar Poin"
            active={editor.isActive('bulletList')}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            • Poin
          </ToolbarButton>
          <ToolbarButton
            title="Daftar Bernomor"
            active={editor.isActive('orderedList')}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            1. Nomor
          </ToolbarButton>
          <ToolbarButton
            title="Kutipan / Blockquote"
            active={editor.isActive('blockquote')}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            ❝ Kutipan
          </ToolbarButton>

          <span className="w-px h-5 bg-slate-300 mx-0.5 shrink-0" aria-hidden="true" />

          <ToolbarButton
            title="Sisipkan / Edit Tautan"
            active={editor.isActive('link')}
            onClick={openLinkPrompt}
          >
            Tautan
          </ToolbarButton>
          <ToolbarButton
            title="Unggah & Sisipkan Gambar di Badan Berita"
            disabled={uploadingImage}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploadingImage ? 'Unggah...' : '+ Gambar'}
          </ToolbarButton>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleInlineImageUpload}
            className="hidden"
          />

          <span className="w-px h-5 bg-slate-300 mx-0.5 shrink-0" aria-hidden="true" />

          <ToolbarButton
            title="Urungkan (Ctrl+Z)"
            disabled={!editor.can().undo()}
            onClick={() => editor.chain().focus().undo().run()}
          >
            ↶
          </ToolbarButton>
          <ToolbarButton
            title="Ulangi (Ctrl+Y)"
            disabled={!editor.can().redo()}
            onClick={() => editor.chain().focus().redo().run()}
          >
            ↷
          </ToolbarButton>
        </div>
      )}

      {/* Bar Input Link Inline */}
      {linkModalOpen && (
        <div className="bg-blue-50/70 border-b border-brand/20 px-3 py-2 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                applyLink(e)
              } else if (e.key === 'Escape') {
                setLinkModalOpen(false)
              }
            }}
            placeholder="https://dataradio.id/... (kosongkan untuk hapus tautan)"
            autoFocus
            className="flex-1 min-w-[200px] rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs focus:outline-none focus:border-brand"
          />
          <button
            type="button"
            onClick={applyLink}
            className="bg-brand text-white px-3 py-1 rounded-md text-xs font-bold cursor-pointer"
          >
            Pasang
          </button>
          <button
            type="button"
            onClick={() => setLinkModalOpen(false)}
            className="text-xs font-semibold text-slate-600 hover:text-ink px-2 py-1 cursor-pointer"
          >
            Batal
          </button>
        </div>
      )}

      {uploadError && (
        <div className="bg-red-50 border-b border-red-200 px-3 py-2 text-xs text-red-700 flex items-center justify-between">
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="font-bold hover:underline cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* Area Konten */}
      {mode === 'visual' && <EditorContent editor={editor} />}

      {mode === 'preview' && (
        <div
          className="prose prose-slate max-w-none min-h-[380px] px-5 py-4 text-[15px] leading-relaxed bg-white"
          dangerouslySetInnerHTML={{
            __html: sanitizeArticleHtml(value || '<p class="text-slate-400">Belum ada isi berita.</p>'),
          }}
        />
      )}

      {mode === 'html' && (
        <textarea
          rows={18}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="<p>Tulis atau tempel kode HTML berita di sini...</p>"
          className="w-full min-h-[380px] px-4 py-3 text-xs sm:text-sm font-mono leading-relaxed text-slate-800 focus:outline-none resize-y"
        />
      )}

      {/* Status Bar Bawah */}
      <div className="bg-slate-50 border-t border-slate-200 px-3.5 py-1.5 flex items-center justify-between text-[11px] text-slate-500">
        <span>
          <strong>{wordCount.toLocaleString('id-ID')}</strong> kata · estimasi baca{' '}
          <strong>{readingMinutes} menit</strong>
        </span>
        <span className="hidden sm:inline">Tip: Tempel teks dari Word/Google Docs otomatis dirapikan</span>
      </div>
    </div>
  )
}
