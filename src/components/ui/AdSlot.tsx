type Props = {
  label?: string
  className?: string
}

// Placeholder slot iklan -- belum terhubung ke jaringan iklan sungguhan (misal Google AdSense).
// Nanti pas siap monetisasi, isi <div> ini dengan script/tag dari penyedia iklan yang dipilih.
export default function AdSlot({label = 'Advertisement', className = ''}: Props) {
  return (
    <div
      className={`border border-dashed border-gray-300 rounded-md flex items-center justify-center text-xs text-gray-400 uppercase tracking-wide py-12 ${className}`}
    >
      {label}
    </div>
  )
}
