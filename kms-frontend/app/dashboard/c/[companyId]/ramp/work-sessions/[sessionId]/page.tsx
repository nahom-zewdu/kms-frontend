import { getUserContext } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { WorkSessionWorkspace } from '@/components/ramp/WorkSessionWorkspace';
import Link from 'next/link';

export default async function RampWorkSessionPage({
  params,
}: {
  params: Promise<{ companyId: string; sessionId: string }>;
}) {
  const { companyId, sessionId } = await params;
  const user = await getUserContext();
  if (!user) redirect('/login');
  if (!user.companies.some((company) => company.id === companyId)) {
    redirect('/dashboard');
  }

  return (
    <div className="min-w-0 max-w-5xl">
      <div className="mb-6">
        <Link
          href={`/dashboard/c/${encodeURIComponent(companyId)}/ramp`}
          className="text-xs text-zinc-500 transition-colors hover:text-zinc-200"
        >
          ← Ramp
        </Link>
      </div>
      <WorkSessionWorkspace companyId={companyId} sessionId={sessionId} />
    </div>
  );
}
