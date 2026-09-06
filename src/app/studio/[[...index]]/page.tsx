import {NextStudio} from 'next-sanity/studio'
import config from '../../../../sanity.config'

export const dynamic = 'force-static'

// [[...index]] (catch-all route opsional) diperlukan karena Sanity Studio punya
// routing internalnya sendiri (misal /studio/structure/post, /studio/vision, dst) --
// Next.js perlu "menyerahkan" semua path di bawah /studio ke Studio, bukan mengaturnya sendiri.
export default function StudioPage() {
  return <NextStudio config={config} />
}
