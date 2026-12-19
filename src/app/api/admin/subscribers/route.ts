import {NextRequest, NextResponse} from 'next/server'
import {prisma} from '@/lib/prisma'
import {getCurrentUser} from '@/lib/auth'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const subscribers = await prisma.subscriber.findMany({
    orderBy: {subscribedAt: 'desc'},
  })
  return NextResponse.json({subscribers})
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({message: 'ID wajib diisi'}, {status: 400})

  await prisma.subscriber.delete({where: {id}}).catch(() => null)
  return NextResponse.json({ok: true})
}
