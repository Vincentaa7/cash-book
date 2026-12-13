// middleware.js - Route Protection
// Redirect ke /login jika belum autentikasi

import { NextResponse } from 'next/server'
import { verifyToken } from '@/lib/auth'

const COOKIE_NAME = 'cash-book-session'

// Route yang tidak butuh autentikasi
const PUBLIC_ROUTES = ['/login']
// Route yang butuh role admin khusus (kosong karena /pengaturan kini dapat diakses member untuk preferensi & profil sendiri)
const ADMIN_ROUTES = []
// Route yang bisa diakses semua member (eksplisit whitelist — tidak perlu tindakan khusus,
// cukup pastikan /pribadi tidak masuk ADMIN_ROUTES)

function redirectNoStore(targetPath, requestUrl) {
  const response = NextResponse.redirect(new URL(targetPath, requestUrl))
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate')
  return response
}

export async function middleware(request) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get(COOKIE_NAME)?.value

  // Cek apakah route publik (/login)
  const isPublicRoute = PUBLIC_ROUTES.some(route => pathname.startsWith(route))

  if (isPublicRoute) {
    if (token) {
      const payload = await verifyToken(token)
      if (payload) {
        return redirectNoStore('/dashboard', request.url)
      }
      // Bersihkan cookie kadaluarsa / tidak valid agar tidak dikirim berulang kali
      const response = NextResponse.next()
      response.cookies.delete(COOKIE_NAME)
      return response
    }
    return NextResponse.next()
  }

  // Root redirect ke dashboard atau login
  if (pathname === '/') {
    if (token) {
      const payload = await verifyToken(token)
      if (payload) {
        return redirectNoStore('/dashboard', request.url)
      }
    }
    return redirectNoStore('/login', request.url)
  }

  // Proteksi semua route non-publik
  if (!token) {
    return redirectNoStore('/login', request.url)
  }

  const payload = await verifyToken(token)
  if (!payload) {
    const response = redirectNoStore('/login', request.url)
    response.cookies.delete(COOKIE_NAME)
    return response
  }

  // Cek akses admin
  const isAdminRoute = ADMIN_ROUTES.some(route => pathname.startsWith(route))
  if (isAdminRoute && payload.role !== 'admin' && payload.role !== 'superadmin') {
    return redirectNoStore('/dashboard', request.url)
  }

  // Tambahkan info user ke header untuk diakses di server components
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-user-id', payload.id)
  requestHeaders.set('x-user-name', payload.name)
  requestHeaders.set('x-user-role', payload.role)
  requestHeaders.set('x-family-id', payload.familyId || '1')

  return NextResponse.next({
    request: { headers: requestHeaders },
  })
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|manifest.json|sw.js|icon-192.png|icon-512.png|apple-touch-icon.png|.*\\.(?:png|jpg|jpeg|svg|ico|webp)$).*)',
  ],
}
