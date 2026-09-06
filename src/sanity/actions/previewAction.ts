import type {DocumentActionComponent, DocumentActionProps} from 'sanity'

// Custom Document Action -- pendekatan yang lebih pasti muncul di toolbar dokumen
// dibanding mengandalkan `document.productionUrl` bawaan, yang ternyata perilakunya
// bisa beda tergantung versi Sanity Studio yang terpasang.
export const previewAction: DocumentActionComponent = (props: DocumentActionProps) => {
  const doc = (props.draft || props.published) as {slug?: {current?: string}} | null
  const slug = doc?.slug?.current

  if (!slug) {
    return null
  }

  return {
    label: 'Buka Preview',
    icon: () => '👁️',
    onHandle: () => {
      const secret = process.env.NEXT_PUBLIC_SANITY_PREVIEW_SECRET || ''
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
      window.open(`${siteUrl}/api/draft?secret=${secret}&slug=${slug}`, '_blank')
      props.onComplete()
    },
  }
}
