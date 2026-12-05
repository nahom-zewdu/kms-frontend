// This API route forwards an authorized company ramp-generation request to the NLP service.

import { getUserContext } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { fetchRampApi } from '@/lib/ramp-api';

type GenerateRampRequest = {
  company_id?: unknown;
  companyId?: unknown;
  role?: unknown;
  employee_name?: unknown;
  employeeName?: unknown;
};

export async function POST(request: Request) {
  const user = await getUserContext();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: GenerateRampRequest;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json({ error: 'A valid JSON object is required.' }, { status: 400 });
    }
    body = parsed as GenerateRampRequest;
  } catch {
    return NextResponse.json({ error: 'A valid JSON body is required.' }, { status: 400 });
  }

  const rawCompanyId = body.company_id ?? body.companyId;
  const rawRole = body.role;
  const rawEmployeeName = body.employee_name ?? body.employeeName ?? '';

  if (typeof rawCompanyId !== 'string' || !rawCompanyId.trim() || rawCompanyId.length > 128) {
    return NextResponse.json({ error: 'A valid company_id is required.' }, { status: 400 });
  }
  if (typeof rawRole !== 'string') {
    return NextResponse.json({ error: 'A valid role is required.' }, { status: 400 });
  }
  if (typeof rawEmployeeName !== 'string' || rawEmployeeName.length > 120) {
    return NextResponse.json({ error: 'employee_name must be 120 characters or fewer.' }, { status: 400 });
  }

  const companyId = rawCompanyId.trim();
  const role = rawRole.trim().toLowerCase().replace(/\\s+/g, '-');
  const employeeName = rawEmployeeName.trim();

  if (!/^[a-z0-9][a-z0-9-]{1,79}$/.test(role)) {
    return NextResponse.json(
      { error: 'Role must be 2–80 characters and contain only letters, numbers, and hyphens.' },
      { status: 400 }
    );
  }

  const membership = user.companies.find((company) => company.id === companyId);
  if (!membership) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  if (membership.role === 'member') {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  }
  if (!user.accessToken) {
    return NextResponse.json(
      { error: 'A valid Supabase access token is required.' },
      { status: 401 }
    );
  }

  try {
    const response = await fetchRampApi('/generate', {
      accessToken: user.accessToken,
      companyId,
      request: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: companyId,
          role,
          employee_name: employeeName,
        }),
      },
    });
    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('[api/ramp-plans:generate]', error);
    return NextResponse.json(
      { error: 'Ramp generation service is temporarily unavailable. Please try again.' },
      { status: 502 }
    );
  }
}
