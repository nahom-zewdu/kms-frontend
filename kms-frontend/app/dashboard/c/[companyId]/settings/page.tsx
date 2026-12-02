import { getUserContext } from '@/lib/auth';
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
  if (!user) return null;

  const membership = user.companies.find((c) => c.id === companyId);
  if (!membership || membership.role !== 'admin') {
    return (
      <PageHeader
        title="Admin access only"
        description="Only company admins can manage integrations."
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Integrations"
        description={`Connect the tools that provide engineering context to ${membership.name}.`}
      />

      <div className="space-y-4">
        <section className="kms-card p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-medium text-white">Workspace details</h2>
          <WorkspaceNameForm companyId={companyId} initialName={membership.name} />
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
