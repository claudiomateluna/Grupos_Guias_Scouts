import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const targetUrl = searchParams.get('url');

  if (!targetUrl) {
    return NextResponse.json({ error: 'Falta el parámetro url' }, { status: 400 });
  }

  try {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(targetUrl.trim());
    } catch {
      return NextResponse.json({ error: 'URL inválida' }, { status: 400 });
    }

    let fetchUrl = targetUrl.trim();
    if (parsedUrl.pathname.includes('/blog/')) {
      const parts = parsedUrl.pathname.split('/').filter(Boolean);
      const slug = parts[parts.length - 1];
      fetchUrl = `${parsedUrl.origin}/api/actividades/export?slug=${encodeURIComponent(slug)}`;
    }

    const res = await fetch(fetchUrl, {
      headers: {
        Accept: 'application/json',
      },
      next: { revalidate: 0 },
    });

    if (!res.ok) {
      if (fetchUrl !== targetUrl) {
        const directRes = await fetch(targetUrl);
        if (directRes.ok) {
          const directJson = await directRes.json();
          return NextResponse.json(directJson);
        }
      }
      return NextResponse.json(
        { error: `No se pudo obtener la actividad remota (${res.status} ${res.statusText})` },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Error al consultar la URL remota' },
      { status: 500 }
    );
  }
}
