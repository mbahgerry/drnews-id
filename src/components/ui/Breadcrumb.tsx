import Link from 'next/link'

type Crumb = {label: string; href?: string}

export default function Breadcrumb({items}: {items: Crumb[]}) {
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-slate-500 mb-3">
      <ol className="flex items-center gap-1.5 min-w-0 overflow-hidden whitespace-nowrap">
        <li className="shrink-0">
          <Link href="/" className="hover:text-brand">
            Beranda
          </Link>
        </li>
        {items.map((item, i) => {
          const isLast = i === items.length - 1
          return (
            <li
              key={i}
              className={`flex items-center gap-1.5 ${isLast ? 'min-w-0 flex-1' : 'shrink-0'}`}
            >
              <span className="text-slate-300 shrink-0">/</span>
              {item.href ? (
                <Link href={item.href} className="hover:text-brand shrink-0">
                  {item.label}
                </Link>
              ) : (
                <span className="text-slate-600 truncate block">{item.label}</span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
