import { getRampRouteContext } from '@/lib/ramp-route-context';
import { NextResponse } from 'next/server';
import { fetchRampApi } from '@/lib/ramp-api';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const context = await getRampRouteContext(request);
  if ('response' in context) return context.response;

  const { sessionId } = await params;
  const response = await fetchRampApi(`/work-sessions/${encodeURIComponent(sessionId)}`, {
    accessToken: context.user.accessToken,
    companyId: context.companyId,
  });
  const data = await response.json().catch(() => ({}));
  return NextResponse.json(data, { status: response.status });
}
