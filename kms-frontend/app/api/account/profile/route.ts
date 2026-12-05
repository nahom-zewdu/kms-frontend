import { getUserContext } from '@/lib/auth';
import { createAdminSupabase } from '@/lib/supabase-admin';
import { NextResponse } from 'next/server';

export async function PATCH(request: Request) {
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
      { error: 'Name must be between 2 and 80 characters.' },
      { status: 400 }
    );
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: 'Account profile updates are not configured.' }, { status: 503 });
  }

  const supabase = createAdminSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .update({ name: name.trim() })
    .eq('id', user.id)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('[api/account/profile]', error.message);
    return NextResponse.json({ error: 'Unable to update account profile.' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Account profile not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, name: name.trim() });
}
