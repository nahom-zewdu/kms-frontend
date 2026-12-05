import { getUserContext } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, Plug, Route, Users } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';

export default async function CompanyOverviewPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  const user = await getUserContext();
  if (!user) redirect('/login');

  const membership = user.companies.find((c) => c.id === companyId);
  if (!membership) redirect('/dashboard');

  const canManage = membership.role === 'admin' || membership.role === 'manager';

  return (
    <div className="min-w-0">
      <PageHeader
        kicker="Workspace"
        title={membership.name}
        description={`Your workspace · ${membership.role}`}
      />

      <section aria-labelledby="ramp-heading" className="mb-8">
        <Link
          href={`/dashboard/c/${companyId}/ramp`}
          className="group relative block overflow-hidden border border-zinc-700 bg-gradient-to-br from-zinc-900 to-[#0b0b0b] p-6 transition hover:border-zinc-500 sm:p-8"
        >
          <div className="flex items-start justify-between gap-5">
            <div className="min-w-0">
              <div className="mb-4 inline-flex items-center gap-2 border border-zinc-700 bg-zinc-950/70 px-2.5 py-1 text-xs text-zinc-400">
                <Route className="h-3.5 w-3.5" />
                Primary workflow
              </div>
              <h2 id="ramp-heading" className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Ramp
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-400">
                Help a new engineer understand this codebase, follow important implementation paths, and find a safe place to start.
              </p>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-white">
                Open Ramp
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </div>
            <Route className="hidden h-8 w-8 shrink-0 text-zinc-600 sm:block" />
          </div>
        </Link>
      </section>

      <section aria-labelledby="workspace-tools-heading">
        <h2 id="workspace-tools-heading" className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-zinc-600">
          Workspace
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href={`/dashboard/c/${companyId}/playbooks`}
            className="group kms-card flex items-start gap-4 p-5 transition hover:border-zinc-700 hover:bg-zinc-900/40"
          >
            <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
            <div className="min-w-0 flex-1">
              <div className="font-medium text-zinc-200">Legacy playbooks</div>
              <p className="mt-1 text-sm leading-5 text-zinc-500">View existing role-based onboarding content</p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-700 transition group-hover:text-zinc-300" />
          </Link>
          {canManage && (
            <Link
              href={`/dashboard/c/${companyId}/members`}
              className="group kms-card flex items-start gap-4 p-5 transition hover:border-zinc-700 hover:bg-zinc-900/40"
            >
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
              <div className="min-w-0 flex-1">
                <div className="font-medium text-zinc-200">Members</div>
                <p className="mt-1 text-sm leading-5 text-zinc-500">Manage people and workspace access</p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-700 transition group-hover:text-zinc-300" />
            </Link>
          )}
          {membership.role === 'admin' && (
            <Link
              href={`/dashboard/c/${companyId}/settings`}
              className="group kms-card flex items-start gap-4 p-5 transition hover:border-zinc-700 hover:bg-zinc-900/40"
            >
              <Plug className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
              <div className="min-w-0 flex-1">
                <div className="font-medium text-zinc-200">Workspace settings</div>
                <p className="mt-1 text-sm leading-5 text-zinc-500">Rename this workspace and manage GitHub and Slack</p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-700 transition group-hover:text-zinc-300" />
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
