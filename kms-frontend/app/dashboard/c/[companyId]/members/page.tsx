import { getUserContext } from '@/lib/auth';
import { redirect } from 'next/navigation';
import MemberList from './MemberList';
import { PageHeader } from '@/components/ui/PageHeader';

export default async function MembersPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  const user = await getUserContext();
  if (!user) redirect('/login');

  const membership = user.companies.find((c) => c.id === companyId);
  if (!membership) redirect('/dashboard');
  if (membership.role !== 'admin' && membership.role !== 'manager') {
    redirect(`/dashboard/c/${companyId}`);
  }

  return (
    <div>
      <PageHeader
        title="Members"
        description={membership.role === 'admin'
          ? 'Manage access to this workspace. Changes do not affect other workspaces.'
          : 'View workspace members. Only admins can change roles or remove access.'}
/>

      <div className="space-y-6">
        {membership.role === 'admin' && (
          <section className="border border-zinc-800 bg-zinc-950/60 p-4">
            <h2 className="text-sm font-medium text-zinc-200">Invitations</h2>
            <p className="mt-1 text-sm leading-5 text-zinc-500">
              Email invitations are not available yet. Add-member actions are hidden until a secure invitation flow is connected.
            </p>
          </section>
        )}

        <section className="kms-card p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-medium text-white">Workspace members</h2>
          <MemberList
            companyId={companyId}
            currentUserId={user.id}
            canManage={membership.role === 'admin'}
          />
        </section>
      </div>
    </div>
  );
}
