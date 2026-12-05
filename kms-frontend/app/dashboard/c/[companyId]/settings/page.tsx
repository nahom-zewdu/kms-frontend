import { getUserContext } from '@/lib/auth';
import { redirect } from 'next/navigation';
import IntegrationCard from './IntegrationCard';
import WorkspaceNameForm from './WorkspaceNameForm';
import { PageHeader } from '@/components/ui/PageHeader';

export default async function SettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ companyId: string }>;
  searchParams: Promise<{ integration_error?: string }>;
}) {
  const { companyId } = await params;
  const { integration_error } = await searchParams;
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
        {integration_error === 'slack_not_configured' && (
          <div role="alert" className="border border-amber-900/60 bg-amber-950/20 p-4 text-sm text-amber-200">
            Slack connection is not configured on this deployment. No connection was created.
          </div>
        )}
        {integration_error === 'github_not_configured' && (
          <div role="alert" className="border border-amber-900/60 bg-amber-950/20 p-4 text-sm text-amber-200">
            GitHub App setup is not configured on this deployment. No installation was started.
          </div>
        )}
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
