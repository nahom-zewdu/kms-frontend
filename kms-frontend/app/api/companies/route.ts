// app/api/companies/route.ts
// This API route handles the creation of a new company for the authenticated user.
// It receives a POST request with the company name, creates the company in the database, and adds the user as an owner and admin of that company.

import { getUserContext } from '@/lib/auth';
import { createServerSupabase } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const user = await getUserContext();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'A valid JSON body is required' }, { status: 400 });
  }

  const name =
    typeof body === 'object' && body !== null && 'name' in body
      ? (body as { name?: unknown }).name
      : undefined;
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
    return NextResponse.json(
      { error: 'Workspace name must be between 2 and 80 characters.' },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabase();
  const companyId = `comp_${crypto.randomUUID()}`;

  const { data: createdCompanyId, error } = await supabase.rpc('create_company_with_owner', {
    p_company_id: companyId,
    p_name: name.trim(),
  });

  if (error || !createdCompanyId) {
    console.error('[api/companies:post]', error?.message || 'RPC returned no company id');
    return NextResponse.json({ error: 'Workspace creation failed. Please try again.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, company_id: createdCompanyId });
}
