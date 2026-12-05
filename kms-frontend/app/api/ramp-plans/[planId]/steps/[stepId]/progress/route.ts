import { getRampRouteContext } from '@/lib/ramp-route-context';
import { NextResponse } from 'next/server';
import { fetchRampApi } from '@/lib/ramp-api';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ planId: string; stepId: string }> }
) {
  const context = await getRampRouteContext(request);
  if ('response' in context) return context.response;

  const { planId, stepId } = await params;
  const body = await request.json().catch(() => ({}));
  const status = body?.status;

  if (status !== 'not_started' && status !== 'in_progress' && status !== 'completed') {
    return NextResponse.json(
      { error: 'status must be not_started, in_progress, or completed' },
      { status: 400 }
    );
  }

  const res = await fetchRampApi(
    `/${encodeURIComponent(planId)}/steps/${encodeURIComponent(stepId)}/progress`,
    {
      accessToken: context.user.accessToken,
      companyId: context.companyId,
      request: {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      },
    }
  );

  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
