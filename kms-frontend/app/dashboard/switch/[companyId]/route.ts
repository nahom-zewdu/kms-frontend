import { getUserContext } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ companyId: string }> }
) {
  const { companyId } = await params;
  const user = await getUserContext();
  if (!user) return NextResponse.redirect(new URL('/login', request.url));

  if (!user.companies.some((company) => company.id === companyId)) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  const cookieStore = await cookies();
  cookieStore.set('active_company_id', companyId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });

  return NextResponse.redirect(
    new URL(`/dashboard/c/${encodeURIComponent(companyId)}`, request.url)
  );
}
