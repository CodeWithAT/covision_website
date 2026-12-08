import { NextResponse } from 'next/server'

const FAVICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0052CB"/><path d="M9 16a7 7 0 0 1 12-4.9l-2.5 2.5A3.5 3.5 0 1 0 18.5 18l2.5 2.5A7 7 0 0 1 9 16z" fill="#FAF9F5"/></svg>'

export async function GET() {
  return new NextResponse(FAVICON_SVG, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  })
}
