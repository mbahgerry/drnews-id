import Link from 'next/link'

type Item = {text: string; link?: string}

export default function BreakingNews({items}: {items: Item[]}) {
  if (!items || items.length === 0) return null

  return (
    <div className="bg-ink text-white overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center gap-4">
        <span className="text-xs font-black uppercase tracking-wider shrink-0 bg-brand text-white px-2 py-0.5 rounded">
          Breaking
        </span>
        <div className="flex gap-8 text-sm font-medium overflow-x-auto whitespace-nowrap">
          {items.map((item, i) =>
            item.link ? (
              <Link key={i} href={`/artikel/${item.link}`} className="hover:underline">
                {item.text}
              </Link>
            ) : (
              <span key={i}>{item.text}</span>
            ),
          )}
        </div>
      </div>
    </div>
  )
}
