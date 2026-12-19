import Link from 'next/link'

type Item = {_key?: string; text: string; link?: string}

function formatTodayId() {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date())
}

export default function BreakingNews({items}: {items: Item[]}) {
  const today = formatTodayId()
  const hasItems = items && items.length > 0

  return (
    <div className="bg-ink text-slate-200 border-b border-white/10 overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {hasItems ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider shrink-0 bg-brand text-white px-2.5 py-0.5 rounded-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
                Breaking
              </span>
              <div className="flex flex-1 min-w-0 items-center gap-6 text-xs sm:text-[13px] font-medium overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {items.map((item, i) =>
                  item.link ? (
                    <Link
                      key={item._key || i}
                      href={`/artikel/${item.link}`}
                      className="text-slate-100 hover:text-brand-light transition-colors truncate"
                    >
                      {item.text}
                    </Link>
                  ) : (
                    <span key={item._key || i} className="text-slate-100 truncate">
                      {item.text}
                    </span>
                  ),
                )}
              </div>
            </>
          ) : (
            <span className="text-xs text-slate-300 font-medium">
              Dataradio.id — Portal Berita Lokal Kota Depok, Nasional &amp; Internasional
            </span>
          )}
        </div>

        <time className="hidden lg:block text-xs text-slate-400 font-medium shrink-0">
          {today}
        </time>
      </div>
    </div>
  )
}
