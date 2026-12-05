import { getUserContext } from '@/lib/auth';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowUpRight, Building2, Plus } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { WorkspaceSwitchLink } from '@/components/layout/WorkspaceSwitchLink';

export default async function DashboardPage() {
  const user = await getUserContext();
  if (!user) redirect('/login');

  return (
    <div className="min-w-0">
      <PageHeader
        title="Workspaces"
        description="Choose a workspace to explore its codebase and onboarding ramp."
        actions={
          <Link href="/dashboard/companies/new" className="kms-btn-primary">
            <Plus className="h-4 w-4" />
            Create workspace
          </Link>
        }
      />

      {user.companies.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No workspaces yet"
          description="Create a workspace to connect a repository and build your first Ramp."
          action={
            <Link href="/dashboard/companies/new" className="kms-btn-primary">
              Create workspace
            </Link>
          }
        />
      ) : (
        <section aria-labelledby="workspace-list-heading">
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 id="workspace-list-heading" className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-600">
              Your workspaces
            </h2>
            <span className="text-xs tabular-nums text-zinc-600">
              {user.companies.length} {user.companies.length === 1 ? 'workspace' : 'workspaces'}
            </span>
          </div>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            {user.companies.map((company) => (
              <WorkspaceSwitchLink
                key={company.id}
                companyId={company.id}
                href={`/dashboard/c/${company.id}`}
                className="group kms-card flex min-w-0 items-start gap-4 p-5 transition hover:border-zinc-700 hover:bg-zinc-900/40"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-zinc-800 bg-zinc-950 text-zinc-500">
                  <Building2 className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-medium text-white">{company.name}</h3>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="border border-zinc-800 px-2 py-0.5 text-[11px] capitalize text-zinc-500">
                      {company.role}
                    </span>
                    {company.is_owner && (
                      <span className="text-[11px] text-zinc-600">Owner</span>
                    )}
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-700 transition group-hover:text-zinc-300" />
              </WorkspaceSwitchLink>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
