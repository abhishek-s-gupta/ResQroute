import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { calculateRoute } from '@/services/routing';

const routeSchema = z.object({
  from: z.object({ lat: z.number(), lng: z.number() }),
  to: z.object({ lat: z.number(), lng: z.number() }),
  withAlternatives: z.boolean().optional().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = routeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const result = await calculateRoute(
      parsed.data.from,
      parsed.data.to,
      parsed.data.withAlternatives
    );

    return NextResponse.json({ route: result });
  } catch (err) {
    console.error('POST /api/routing error:', err);
    return NextResponse.json({ error: 'Failed to calculate route' }, { status: 500 });
  }
}
