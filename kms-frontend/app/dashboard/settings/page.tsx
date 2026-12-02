import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getUserContext } from '@/lib/auth';
import { PageHeader } from '@/components/ui/PageHeader';
import AccountProfileForm from './AccountProfileForm';
import AccountPasswordForm from './AccountPasswordForm';
import { WorkspaceSwitchLink } from '@/components/layout/WorkspaceSwitchLink';

export default async function AccountSettingsPage() {
  const user = await getUserContext();
  if (!user) redirect('/login');

  return (
    <div className="min-w-0">
      <PageHeader
        title="Account"
        description="Manage your personal profile and sign-in security."
      />

      <div className="space-y-5">
        <section className="kms-card p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-medium text-white">Profile</h2>
          <div className="mb-5 space-y-1 text-sm">
            <div className="text-zinc-500">Email</div>
            <div className="break-all text-zinc-200">{user.email || 'No email address available'}</div>
          </div>
          <AccountProfileForm initialName={user.name} />
        </section>

        <section className="kms-card p-5 sm:p-6">
          <h2 className="mb-2 text-sm font-medium text-white">Sign-in security</h2>
          <p className="mb-5 text-sm leading-5 text-zinc-500">
            Use a unique password with at least 12 characters.
          </p>
          <AccountPasswordForm />
        </section>

        <section className="kms-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-medium text-white">Workspaces</h2>
              <p className="mt-1 text-sm text-zinc-500">
                {user.companies.length} {user.companies.length === 1 ? 'workspace' : 'workspaces'} · {user.plan.toUpperCase()} plan
              </p>
            </div>
            <Link href="/dashboard" className="kms-btn-secondary">View workspaces</Link>
          </div>
          {user.companies.length > 0 && (
            <ul className="mt-4 divide-y divide-zinc-800">
              {user.companies.map((company) => (
                <li key={company.id} className="flex items-center justify-between gap-4 py-3">
                  <WorkspaceSwitchLink
                    companyId={company.id}
                    href={`/dashboard/c/${company.id}`}
                    className="min-w-0 truncate text-sm font-medium text-zinc-200 hover:text-white"
                  >
                    {company.name}
                  </WorkspaceSwitchLink>
                  <span className="shrink-0 text-xs capitalize text-zinc-500">{company.role}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
