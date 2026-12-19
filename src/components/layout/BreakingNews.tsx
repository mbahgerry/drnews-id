import Link from 'next/link'

type Item = {_key?: string; text: string; link?: string}

export default function BreakingNews({items}: {items: Item[]}) {
  if (!items || items.length === 0) return null

  return (
    <div className="bg-ink text-white overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center gap-4">
        <span className="text-xs font-black uppercase tracking-wider shrink-0 bg-brand text-white px-2 py-0.5 rounded">
          Breaking
        </span>
        <div className="flex flex-1 min-w-0 gap-8 text-sm font-medium overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* key memakai _key dari Sanity (stabil per item) -- kalau editor menyisipkan
              item baru di tengah daftar, index array akan menggeser semua key sesudahnya
              dan React salah mencocokkan elemen lama dengan konten baru. */}
          {items.map((item, i) =>
            item.link ? (
              <Link key={item._key || i} href={`/artikel/${item.link}`} className="hover:underline">
                {item.text}
              </Link>
            ) : (
              <span key={item._key || i}>{item.text}</span>
            ),
          )}
        </div>
      </div>
    </div>
  )
}
