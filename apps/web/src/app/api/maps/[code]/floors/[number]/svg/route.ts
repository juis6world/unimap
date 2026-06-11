import { NextResponse } from 'next/server';

import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Params = { code: string; number: string };

/**
 * Proxies the backend's `/maps/buildings/:code/floors/:n/svg` endpoint
 * (which 302-redirects to a presigned S3/MinIO URL) and streams the
 * resulting SVG body back to the client. This avoids any storage-side
 * CORS pitfalls and keeps the SVG fetch on the same origin.
 */
export async function GET(request: Request, ctx: { params: Promise<Params> }) {
  const { code, number } = await ctx.params;
  const floorNumber = Number.parseInt(number, 10);
  if (!code || Number.isNaN(floorNumber)) {
    return NextResponse.json({ error: 'Invalid path parameters' }, { status: 400 });
  }

  const upstreamUrl = `${env.apiUrl}/maps/buildings/${encodeURIComponent(code)}/floors/${floorNumber}/svg`;
  const cookie = request.headers.get('cookie');

  const upstreamResponse = await fetch(upstreamUrl, {
    method: 'GET',
    headers: cookie ? { cookie } : undefined,
    redirect: 'follow',
    cache: 'no-store',
  });

  if (!upstreamResponse.ok) {
    return NextResponse.json(
      { error: 'Upstream error', status: upstreamResponse.status },
      { status: upstreamResponse.status },
    );
  }

  const body = await upstreamResponse.text();
  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'private, max-age=60',
    },
  });
}
