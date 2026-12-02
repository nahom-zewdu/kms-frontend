import { requireRole } from '@/lib/permissions';
import InviteForm from './InviteForm';
import UserList from './UserList';
import { PageHeader } from '@/components/ui/PageHeader';

export default async function SettingsPage() {
  const user = await requireRole('admin');
  if (!user) {
    return (
      <div>
        <PageHeader title="Team access" description="Only account admins can manage team access." />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Account settings"
        description="Invite teammates and manage their access to your account."
      />

      <div className="space-y-6">
        <section className="kms-card p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-medium text-white">Invite teammate</h2>
          <InviteForm />
        </section>

        <section className="kms-card p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-medium text-white">Account team</h2>
          <UserList />
        </section>
      </div>
    </div>
  );
}
