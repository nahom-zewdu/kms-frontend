import { getRampRouteContext } from '@/lib/ramp-route-context';
import { NextResponse } from 'next/server';
import { fetchRampApi } from '@/lib/ramp-api';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ planId: string }> }
) {
  const context = await getRampRouteContext(request);
  if ('response' in context) return context.response;

  const { planId } = await params;
  const res = await fetchRampApi(
    `/${encodeURIComponent(planId)}/feedback-summary`,
    { accessToken: context.user.accessToken, companyId: context.companyId }
  );
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
