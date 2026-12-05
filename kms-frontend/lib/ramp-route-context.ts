import { getUserContext } from '@/lib/auth';
import { NextResponse } from 'next/server';

type UserContext = NonNullable<Awaited<ReturnType<typeof getUserContext>>>;

type RampRouteContext =
  | { user: UserContext; companyId: string }
  | { response: NextResponse };

export async function getRampRouteContext(request: Request): Promise<RampRouteContext> {
  const user = await getUserContext();
  if (!user) {
    return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const companyId = new URL(request.url).searchParams.get('companyId');
  if (!companyId) {
    return {
      response: NextResponse.json({ error: 'companyId is required' }, { status: 400 }),
    };
  }

  if (!user.companies.some((company) => company.id === companyId)) {
    return { response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  if (!user.accessToken) {
    return {
      response: NextResponse.json(
        { error: 'A valid Supabase access token is required.' },
        { status: 401 }
      ),
    };
  }

  return { user, companyId };
}
