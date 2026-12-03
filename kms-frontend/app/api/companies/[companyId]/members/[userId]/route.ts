import { getUserContext } from '@/lib/auth';
import { createServerSupabase } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';

type RouteContext = {
  params: Promise<{ companyId: string; userId: string }>;
};

async function requireWorkspaceAdmin(companyId: string) {
  const user = await getUserContext();
  if (!user) {
    return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const membership = user.companies.find((company) => company.id === companyId);
  if (!membership || membership.role !== 'admin') {
    return { response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  return { user, membership };
}

async function getTargetMembership(companyId: string, userId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from('company_members')
    .select('id, is_owner, role')
    .eq('company_id', companyId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    return { response: NextResponse.json({ error: 'Unable to verify membership' }, { status: 500 }) };
  }
  if (!data) {
    return { response: NextResponse.json({ error: 'Membership not found' }, { status: 404 }) };
  }
  if (data.is_owner) {
    return { response: NextResponse.json({ error: 'Workspace owners cannot be changed' }, { status: 403 }) };
  }

  return { supabase, target: data };
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { companyId, userId } = await params;
  const access = await requireWorkspaceAdmin(companyId);
  if ('response' in access) return access.response;
  if (userId === access.user.id) {
    return NextResponse.json({ error: 'You cannot change your own role' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'A valid JSON body is required' }, { status: 400 });
  }

  const role =
    typeof body === 'object' && body !== null && 'role' in body
      ? (body as { role?: unknown }).role
      : undefined;
  if (role !== 'admin' && role !== 'manager' && role !== 'member') {
    return NextResponse.json({ error: 'A valid role is required' }, { status: 400 });
  }

  const target = await getTargetMembership(companyId, userId);
  if ('response' in target) return target.response;

  if (target.target.role === 'admin' && role !== 'admin') {
    const { data: anotherAdmin, error: adminLookupError } = await target.supabase
      .from('company_members')
      .select('user_id')
      .eq('company_id', companyId)
      .eq('role', 'admin')
      .neq('user_id', userId)
      .limit(1)
      .maybeSingle();

    if (adminLookupError) {
      return NextResponse.json({ error: 'Unable to verify workspace administrators' }, { status: 500 });
    }
    if (!anotherAdmin) {
      return NextResponse.json(
        { error: 'At least one workspace admin must remain.' },
        { status: 409 }
      );
    }
  }

  const { data, error } = await target.supabase
    .from('company_members')
    .update({ role })
    .eq('id', target.target.id)
    .eq('company_id', companyId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: 'Unable to update membership role' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Membership role was not updated' }, { status: 409 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { companyId, userId } = await params;
  const access = await requireWorkspaceAdmin(companyId);
  if ('response' in access) return access.response;
  if (userId === access.user.id) {
    return NextResponse.json({ error: 'You cannot remove your own membership' }, { status: 403 });
  }

  const target = await getTargetMembership(companyId, userId);
  if ('response' in target) return target.response;

  if (target.target.role === 'admin') {
    const { data: anotherAdmin, error: adminLookupError } = await target.supabase
      .from('company_members')
      .select('user_id')
      .eq('company_id', companyId)
      .eq('role', 'admin')
      .neq('user_id', userId)
      .limit(1)
      .maybeSingle();

    if (adminLookupError) {
      return NextResponse.json({ error: 'Unable to verify workspace administrators' }, { status: 500 });
    }
    if (!anotherAdmin) {
      return NextResponse.json(
        { error: 'At least one workspace admin must remain.' },
        { status: 409 }
      );
    }
  }

  const { data, error } = await target.supabase
    .from('company_members')
    .delete()
    .eq('id', target.target.id)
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
