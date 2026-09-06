import Link from 'next/link'

type Category = {title: string; slug: string}

// Navigasi kategori versi desktop (horizontal, scrollable) -- Server Component biasa,
// karena tidak butuh interaktivitas apapun.
export default function Navbar({categories}: {categories: Category[]}) {
  return (
    <nav className="hidden md:flex gap-6 overflow-x-auto">
      {categories.map((cat) => (
        <Link
          key={cat.slug}
          href={`/kategori/${cat.slug}`}
          className="text-sm font-semibold uppercase tracking-wide whitespace-nowrap hover:text-brand"
        >
          {cat.title}
        </Link>
      ))}
    </nav>
  )
}
