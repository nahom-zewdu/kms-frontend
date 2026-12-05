import { getUserContext } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase-server';
import { BookOpen } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';

export default async function PlaybooksPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  const user = await getUserContext();
  if (!user) redirect('/login');

  const membership = user.companies.find((c) => c.id === companyId);
  if (!membership) redirect('/dashboard');

  const supabase = await createServerSupabase();

  const { data: playbooks, error } = await supabase
    .from('playbooks')
    .select('*')
    .eq('company_id', companyId)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[company playbooks] failed to load:', error.message);
  }

  return (
    <div>
      <PageHeader
        title="Legacy playbooks"
        description="Existing role-based onboarding content. Ramp is the recommended way to create codebase-grounded onboarding paths."
      />

      {error ? (
        <div role="alert" className="border border-red-900 bg-red-950/30 p-4 text-sm text-red-300">
          Could not load playbooks. Refresh the page to try again.
        </div>
      ) : playbooks && playbooks.length > 0 ? (
        <div className="grid min-w-0 grid-cols-1 gap-2 md:grid-cols-2">
          {playbooks.map((playbook: { id: string; title: string; generated_for?: string; created_at: string; role: string }) => (
            <article
              key={playbook.id}
              className="kms-card min-w-0 p-4 sm:p-5"
            >
              <div className="break-words text-base font-medium">{playbook.title}</div>
              <div className="mt-1 break-words text-sm text-zinc-500">
                {playbook.generated_for ? `For ${playbook.generated_for}` : 'New hire'}
              </div>
              <div className="mt-4 text-xs text-zinc-600">
                Created {new Date(playbook.created_at).toLocaleDateString()}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={BookOpen}
          title="No legacy playbooks"
          description="This workspace has no legacy playbooks. Use Ramp to generate onboarding from indexed repository evidence."
        />
      )}
    </div>
  );
}
