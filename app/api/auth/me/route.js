// app/api/auth/me/route.js - Get current user info + familyName in a single round-trip

import { NextResponse } from 'next/server'
import { getSession, clearSessionCookie } from '@/lib/auth'
import prisma from '@/lib/db'

export async function GET() {
  try {
    const noStore = { 'Cache-Control': 'no-store' }
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401, headers: noStore })
    }

    const familyId = session.familyId || '1'

    const [member, settings] = await Promise.all([
      prisma.member.findUnique({
        where: { id: session.id },
        select: { id: true, familyId: true, name: true, email: true, role: true, avatarColor: true, isActive: true },
      }),
      prisma.appSettings.findUnique({
        where: { id: familyId },
        select: { familyName: true },
      }),
    ])

    if (!member || !member.isActive) {
      const cookieOptions = clearSessionCookie()
      const response = NextResponse.json({ error: 'Sesi tidak valid' }, { status: 401, headers: noStore })
      response.cookies.set(cookieOptions)
      return response
    }

    return NextResponse.json(
      {
        user: {
          ...member,
          familyId: member.familyId || '1',
        },
        familyName: settings?.familyName || 'Cash Book',
      },
      { headers: noStore }
    )
  } catch (error) {
    console.error('Get me error:', error)
    return NextResponse.json(
      { error: 'Terjadi kesalahan server' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}
