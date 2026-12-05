import { getRampRouteContext } from '@/lib/ramp-route-context';
import { NextResponse } from 'next/server';
import { fetchRampApi } from '@/lib/ramp-api';

type RouteContext = { params: Promise<{ planId: string; stepId: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const context = await getRampRouteContext(request);
  if ('response' in context) return context.response;

  const { planId, stepId } = await params;
  const res = await fetchRampApi(
    `/${encodeURIComponent(planId)}/steps/${encodeURIComponent(stepId)}/feedback`,
    { accessToken: context.user.accessToken, companyId: context.companyId }
  );
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}

export async function PUT(request: Request, { params }: RouteContext) {
  const context = await getRampRouteContext(request);
  if ('response' in context) return context.response;

  const body = await request.json().catch(() => ({}));
  const rating = body?.rating;
  const reason = body?.reason;
  if (!['useful', 'partially_useful', 'not_useful'].includes(rating)) {
    return NextResponse.json({ error: 'A valid feedback rating is required.' }, { status: 400 });
  }
  if (reason !== undefined && reason !== null && typeof reason !== 'string') {
    return NextResponse.json({ error: 'Feedback reason must be text.' }, { status: 400 });
  }
  if (typeof reason === 'string' && reason.length > 1000) {
    return NextResponse.json({ error: 'Feedback reason must be 1000 characters or fewer.' }, { status: 400 });
  }

  const { planId, stepId } = await params;
  const res = await fetchRampApi(
    `/${encodeURIComponent(planId)}/steps/${encodeURIComponent(stepId)}/feedback`,
    {
      accessToken: context.user.accessToken,
      companyId: context.companyId,
      request: {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, reason }),
      },
    }
  );
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
