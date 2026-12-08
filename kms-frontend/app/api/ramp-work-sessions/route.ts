import { getUserContext } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { fetchRampApi } from '@/lib/ramp-api';

type CreateWorkSessionRequest = {
  company_id?: unknown;
  task?: unknown;
};

export async function POST(request: Request) {
  const user = await getUserContext();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: CreateWorkSessionRequest;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json({ error: 'A valid JSON object is required.' }, { status: 400 });
    }
    body = parsed as CreateWorkSessionRequest;
  } catch {
    return NextResponse.json({ error: 'A valid JSON body is required.' }, { status: 400 });
  }

  if (typeof body.company_id !== 'string' || !body.company_id.trim()) {
    return NextResponse.json({ error: 'company_id is required.' }, { status: 400 });
  }
  if (!body.task || typeof body.task !== 'object' || Array.isArray(body.task)) {
    return NextResponse.json({ error: 'task must be an object.' }, { status: 400 });
  }

  const companyId = body.company_id.trim();
  if (!user.companies.some((company) => company.id === companyId)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (!user.accessToken) {
    return NextResponse.json(
      { error: 'A valid Supabase access token is required.' },
      { status: 401 }
    );
  }

  try {
    const response = await fetchRampApi('/work-sessions', {
      accessToken: user.accessToken,
      companyId,
      request: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: body.task }),
      },
    });
    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('[api/ramp-work-sessions:POST]', error);
    return NextResponse.json(
      { error: 'Work session service is temporarily unavailable.' },
      { status: 502 }
    );
  }
}
