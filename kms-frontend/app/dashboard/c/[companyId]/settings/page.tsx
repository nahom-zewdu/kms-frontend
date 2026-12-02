import { getUserContext } from '@/lib/auth';
import { redirect } from 'next/navigation';
import IntegrationCard from './IntegrationCard';
import WorkspaceNameForm from './WorkspaceNameForm';
import { PageHeader } from '@/components/ui/PageHeader';

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  const user = await getUserContext();
  if (!user) redirect('/login');

  const membership = user.companies.find((c) => c.id === companyId);
  if (!membership) redirect('/dashboard');
  if (membership.role !== 'admin') {
    return (
      <PageHeader
        title="Admin access only"
        description="Only workspace admins can manage details and integrations."
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Workspace settings"
        description={`Manage ${membership.name} and connect engineering tools.`}
      />

      <div className="space-y-4">
        <section className="kms-card p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-medium text-white">Workspace details</h2>
          <WorkspaceNameForm key={companyId} companyId={companyId} initialName={membership.name} />
        </section>

        <IntegrationCard
          companyId={companyId}
          provider="slack"
          title="Slack"
          description="Connect a Slack workspace to make relevant team discussions available as context."
        />

        <IntegrationCard
          companyId={companyId}
          provider="github"
          title="GitHub"
          description="Install the GitHub App and select repositories to index for Ramp."
        />
      </div>
    </div>
  );
}
