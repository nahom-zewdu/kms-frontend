'use client';

import { useEffect, useState } from 'react';

type WorkSession = {
  id: string;
  state: string;
  readiness: string;
  task: {
    title: string;
    description: string;
    repository: string;
    issue_number?: number | null;
    source_url?: string | null;
    expected_outcome?: string | null;
    source_verification?: {
      status?: string;
      verified_at?: string;
      issue_state?: string;
      labels?: string[];
      assignee?: string | null;
    };
  };
  investigation?: {
    system_context?: unknown[];
    behavior_to_trace?: unknown[];
    verification?: unknown[];
    unknowns?: unknown[];
  };
  created_at: string;
};

export function WorkSessionWorkspace({
  companyId,
  sessionId,
}: {
  companyId: string;
  sessionId: string;
}) {
  const [session, setSession] = useState<WorkSession | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(
      `/api/ramp-work-sessions/${encodeURIComponent(sessionId)}?companyId=${encodeURIComponent(companyId)}`,
      { cache: 'no-store' }
    )
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.success || !data.session) {
          throw new Error(data.detail || data.error || 'Work session could not be loaded.');
        }
        if (active) setSession(data.session);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Work session could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [companyId, sessionId]);

  if (loading) return <p className="text-sm text-zinc-500">Loading work session…</p>;
  if (error) return <p role="alert" className="text-sm text-red-400">{error}</p>;
  if (!session) return null;

  const verification = session.task.source_verification;
  const investigationSections: { label: string; entries: unknown[] | undefined }[] = [
    { label: 'System context', entries: session.investigation?.system_context },
    { label: 'Behavior to trace', entries: session.investigation?.behavior_to_trace },
    { label: 'Verification', entries: session.investigation?.verification },
    { label: 'Open questions', entries: session.investigation?.unknowns },
  ];

  return (
    <div className="max-w-4xl space-y-8">
      <header className="border-b border-zinc-900 pb-6">
        <p className="text-xs uppercase tracking-wide text-zinc-600">Ramp work session</p>
        <h1 className="mt-2 break-words text-3xl font-semibold tracking-tight text-zinc-100">
          {session.task.title}
        </h1>
        <p className="mt-2 text-sm text-zinc-500">{session.task.repository}</p>
      </header>

      <section className="kms-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-zinc-100">Task source</h2>
          <span className={verification?.status === 'verified'
            ? 'border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-xs text-emerald-300'
            : 'border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-400'
          }>
            {verification?.status === 'verified' ? 'GitHub issue verified' : 'User-supplied task'}
          </span>
        </div>
        {session.task.source_url ? (
          <a
            href={session.task.source_url}
            target="_blank"
            rel="noreferrer"
            className="text-sm text-sky-400 underline underline-offset-4"
          >
            {session.task.issue_number ? `Issue #${session.task.issue_number}` : 'Open task source'}
          </a>
        ) : null}
        <p className="whitespace-pre-wrap text-sm leading-7 text-zinc-300">{session.task.description}</p>
        {session.task.expected_outcome ? (
          <div className="border-t border-zinc-800 pt-4">
            <h3 className="text-xs font-medium uppercase tracking-wide text-zinc-500">Expected outcome</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-300">{session.task.expected_outcome}</p>
          </div>
        ) : null}
        {verification?.status === 'verified' ? (
          <p className="text-xs text-zinc-600">
            Verified against GitHub {verification.verified_at ? `at ${new Date(verification.verified_at).toLocaleString()}` : ''}.
            {verification.issue_state ? ` Issue state: ${verification.issue_state}.` : ''}
          </p>
        ) : (
          <p className="text-xs text-zinc-600">
            This task description was supplied by the engineer and has not been independently verified against GitHub.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-zinc-100">Investigation</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {investigationSections.map(({ label, entries }) => (
            <div key={String(label)} className="kms-card p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm text-zinc-300">{label}</h3>
                <span className="text-xs tabular-nums text-zinc-600">
                  {Array.isArray(entries) ? entries.length : 0}
                </span>
              </div>
              <p className="mt-2 text-xs text-zinc-600">No evidence attached yet.</p>
            </div>
          ))}
        </div>
        <p className="text-xs leading-5 text-zinc-600">
          This is the first work-session slice: task capture, source provenance, and scoped persistence are in place. Evidence discovery, behavior tracing, and readiness updates are not wired up yet.
        </p>
      </section>
    </div>
  );
}
