import {createHash, randomBytes} from 'node:crypto'
import {cookies} from 'next/headers'
import type {UserRole} from '@prisma/client'
import bcrypt from 'bcryptjs'
import {prisma} from './prisma'

export const SESSION_COOKIE_NAME = 'drnews_session'
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7 // 7 hari

export type AuthUser = {
  id: string
  email: string
  name: string
  role: UserRole
  authorId: string | null
}

export function isAdmin(user: Pick<AuthUser, 'role'>): boolean {
  return user.role === 'ADMIN'
}

export function canPublish(user: Pick<AuthUser, 'role'>): boolean {
  return user.role === 'ADMIN' || user.role === 'EDITOR'
}

export function canManageTaxonomy(user: Pick<AuthUser, 'role'>): boolean {
  return user.role === 'ADMIN' || user.role === 'EDITOR'
}

export function canAccessArticle(
  user: Pick<AuthUser, 'id' | 'role' | 'authorId'>,
  article: {createdById?: string | null; authorId?: string | null},
): boolean {
  if (canPublish(user)) return true
  if (article.createdById && article.createdById === user.id) return true
  if (user.authorId && article.authorId && article.authorId === user.authorId) return true
  return false
}

export function roleLabel(role: UserRole): string {
  if (role === 'ADMIN') return 'Admin'
  if (role === 'EDITOR') return 'Redaktur'
  return 'Wartawan'
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash)
}

export async function createSession(userId: string) {
  const rawToken = randomBytes(32).toString('hex')
  const tokenHash = hashToken(rawToken)
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS)

  await prisma.session.create({
    data: {tokenHash, userId, expiresAt},
  })

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  })
}

export async function destroySession() {
  const cookieStore = await cookies()
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value
  if (rawToken) {
    await prisma.session.deleteMany({where: {tokenHash: hashToken(rawToken)}}).catch(() => {})
  }
  cookieStore.delete(SESSION_COOKIE_NAME)
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies()
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value
  if (!rawToken) return null

  const session = await prisma.session.findUnique({
    where: {tokenHash: hashToken(rawToken)},
    include: {
      user: {
        select: {id: true, email: true, name: true, role: true, authorId: true},
      },
    },
  })

  if (!session || session.expiresAt < new Date()) {
    if (session) {
      await prisma.session.delete({where: {id: session.id}}).catch(() => {})
    }
    return null
  }

  return session.user
}
