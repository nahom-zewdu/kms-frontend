import { getUserContext } from '@/lib/auth';
import { createAdminSupabase } from '@/lib/supabase-admin';
import { NextResponse } from 'next/server';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ companyId: string }> }
) {
  const { companyId } = await params;
  const user = await getUserContext();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const membership = user.companies.find((company) => company.id === companyId);
  if (!membership || membership.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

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

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: 'Workspace updates are not configured.' }, { status: 503 });
  }

  const supabase = createAdminSupabase();
  const { data, error } = await supabase
    .from('companies')
    .update({ name: name.trim() })
    .eq('id', companyId)
    .select('id, name')
    .maybeSingle();

  if (error) {
    console.error('[api/companies:patch]', error.message);
    return NextResponse.json({ error: 'Unable to update workspace name.' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Workspace not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, name: data.name });
}
