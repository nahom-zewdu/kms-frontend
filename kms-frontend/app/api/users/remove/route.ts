import { requireRole } from '@/lib/permissions';
import { createServerSupabase } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  let user;
  try {
    user = await requireRole('admin');
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'A valid JSON body is required' }, { status: 400 });
  }

  const userId =
    typeof body === 'object' && body !== null && 'userId' in body
      ? (body as { userId?: unknown }).userId
      : undefined;
  if (typeof userId !== 'string' || !userId.trim()) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  }
  if (userId === user.id) {
    return NextResponse.json({ error: 'You cannot remove your own membership' }, { status: 403 });
  }

  const companyId = user.activeCompany?.id;
  if (!companyId) {
    return NextResponse.json({ error: 'No active workspace found' }, { status: 403 });
  }

  const supabase = await createServerSupabase();
  const { data: membership, error: lookupError } = await supabase
    .from('company_members')
    .select('id, is_owner')
    .eq('user_id', userId)
    .eq('company_id', companyId)
    .maybeSingle();

  if (lookupError) {
    return NextResponse.json({ error: 'Unable to verify workspace membership' }, { status: 500 });
  }
  if (!membership) {
    return NextResponse.json({ error: 'Workspace membership not found' }, { status: 404 });
  }
  if (membership.is_owner) {
    return NextResponse.json({ error: 'Workspace owners cannot be removed' }, { status: 403 });
  }

  const { data, error } = await supabase
    .from('company_members')
    .delete()
    .eq('id', membership.id)
    .eq('company_id', companyId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: 'Unable to remove workspace membership' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Membership was not removed' }, { status: 409 });
  }

  return NextResponse.json({ ok: true });
}
