import { getUserContext } from '@/lib/auth';
import { createServerSupabase } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';

export async function GET() {
  const user = await getUserContext();
  if (!user?.isAdmin || !user.activeCompany) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from('company_members')
    .select(`
      user_id,
      role,
      is_owner,
      profiles:user_id (
        name,
        email
      )
    `)
    .eq('company_id', user.activeCompany.id);

  if (error) {
    return NextResponse.json({ error: 'Unable to load workspace members' }, { status: 500 });
  }

  const users = (data || []).map((membership) => {
    const profile = Array.isArray(membership.profiles)
      ? membership.profiles[0]
      : membership.profiles;

    return {
      id: membership.user_id,
      email: profile?.email ?? '',
      name: profile?.name ?? '',
      role: membership.role,
      is_owner: membership.is_owner,
    };
  });

  return NextResponse.json({ users });
}
