// app/api/integrations/github/start/route.ts
// This route is used to start the GitHub integration flow. 
// It generates a state parameter, stores it in a cookie, and redirects the user to the GitHub app installation page.

import { getUserContext } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { buildGitHubAppState, encodeGitHubAppState } from '@/lib/github-app-state';

export async function GET(request: Request) {
  const user = await getUserContext();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const companyId = new URL(request.url).searchParams.get('companyId');
  if (!companyId) return NextResponse.json({ error: 'Missing companyId' }, { status: 400 });

  const membership = user.companies.find(c => c.id === companyId);
  if (!membership || membership.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const slug = process.env.GITHUB_APP_SLUG;
  if (!slug) {
    return NextResponse.redirect(
      new URL(`/dashboard/c/${encodeURIComponent(companyId)}/settings?integration_error=github_not_configured`, request.url)
    );
  }

  const state = encodeGitHubAppState(buildGitHubAppState(companyId, user.id));
  const cookieStore = await cookies();
  cookieStore.set('github_app_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 600,
  });
  cookieStore.set('github_app_state_used', '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });

  const url = `https://github.com/apps/${slug}/installations/new?state=${encodeURIComponent(state)}`;
  return NextResponse.redirect(url);
}
