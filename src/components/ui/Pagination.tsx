import Link from 'next/link'

type Props = {
  currentPage: number
  totalPages: number
  basePath: string // contoh: '/artikel'
}

export default function Pagination({currentPage, totalPages, basePath}: Props) {
  if (totalPages <= 1) return null

  const prevPage = currentPage - 1
  const nextPage = currentPage + 1

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-4 mt-10">
      {prevPage >= 1 ? (
        <Link
          href={prevPage === 1 ? basePath : `${basePath}?page=${prevPage}`}
          className="text-sm font-semibold px-4 py-2 border border-gray-300 rounded-md hover:bg-brand hover:border-brand hover:text-white transition-colors"
        >
          ← Sebelumnya
        </Link>
      ) : (
        <span className="text-sm px-4 py-2 border border-gray-200 text-gray-300 rounded-md">← Sebelumnya</span>
      )}

      <span className="text-sm text-gray-500">
        Halaman {currentPage} dari {totalPages}
      </span>

      {nextPage <= totalPages ? (
        <Link
          href={`${basePath}?page=${nextPage}`}
          className="text-sm font-semibold px-4 py-2 border border-gray-300 rounded-md hover:bg-brand hover:border-brand hover:text-white transition-colors"
        >
          Selanjutnya →
        </Link>
      ) : (
        <span className="text-sm px-4 py-2 border border-gray-200 text-gray-300 rounded-md">Selanjutnya →</span>
      )}
    </nav>
  )
}
