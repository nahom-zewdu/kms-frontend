import { redirect } from 'next/navigation';
import { getUserContext } from '@/lib/auth';
import { PageHeader } from '@/components/ui/PageHeader';

export default async function PlanPage() {
  const user = await getUserContext();
  if (!user) redirect('/login');

  return (
    <div className="min-w-0">
      <PageHeader
        title="Plan"
        description="View your current plan and workspace usage."
      />

      <section className="kms-card max-w-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">
              Current plan
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">
              {user.plan.toUpperCase()}
            </h2>
          </div>
          <span className="border border-zinc-800 px-2.5 py-1 text-xs text-zinc-500">
            Billing not enabled
          </span>
        </div>

        <div className="mt-6 border-t border-zinc-800 pt-5">
          <div className="text-sm font-medium text-zinc-200">Legacy playbooks</div>
          <p className="mt-1 text-sm text-zinc-500">
            {user.maxPlaybooks === null
              ? `${user.activePlaybooks} active · no plan limit recorded`
              : `${user.activePlaybooks} active · ${user.maxPlaybooks} plan limit`}
          </p>
        </div>

        <p className="mt-6 text-sm leading-6 text-zinc-500">
          Self-serve upgrades, invoices, and subscription changes are not available yet.
          The plan shown here reflects the account record; it does not imply that checkout is active.
        </p>
      </section>
    </div>
  );
}
