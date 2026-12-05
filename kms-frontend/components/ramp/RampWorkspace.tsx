// components/ramp/RampWorkspace.tsx
// This component renders a workspace for a ramp plan, displaying the steps and allowing users to ask questions about the plan. 
// It includes a chat interface that interacts with an API to fetch answers based on the context of the ramp plan.

'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

type StepStatus = 'not_started' | 'in_progress' | 'completed';

type Evidence = {
  source?: string;
  module_path?: string;
  file_path?: string;
  record_id?: string;
};

type ImplementationBoundary = {
  method?: string | null;
  path?: string | null;
  handler?: string | null;
  handler_file?: string | null;
  operation?: string | null;
  call_file?: string | null;
  next_inspection_target?: string | null;
};

type ImplementationBranch = {
  label?: string | null;
  operation?: ImplementationBoundary | null;
};

type FileRef =
  | string
  | {
      path?: string | null;
      file_name?: string | null;
      github_url?: string | null;
      module_path?: string | null;
      repository_id?: string | null;
    }
  | null
  | undefined;

type NormalizedFile = {
  key: string;
  label: string;
  path: string;
  github_url?: string | null;
  repository_id?: string | null;
};

type Step = {
  id?: string;
  order: number;
  title: string;
  why?: string;
  understand?: string;
  do?: string;
  done_when?: string;
  risk_tier?: string;
  owners?: string[];
  status?: StepStatus | string | null;
  progress?: { status?: StepStatus | string | null } | null;
  target?: {
    type?: string;
    path?: string;
    repo?: string | null;
    default_branch?: string | null;
    files?: FileRef[];
  };
  evidence?: Evidence[];
  implementation_boundary?: ImplementationBoundary | null;
  implementation_branches?: ImplementationBranch[];
};

type Plan = {
  id?: string;
  plan_id?: string;
  title?: string;
  role?: string;
  employee_name?: string;
  steps?: Step[];
  meta?: {
    module_count?: number;
    file_count?: number;
    owner_coverage?: number;
    architecture_layers?: string[];
    generated_at?: string;
  };
};

type SourceRef = string | { source?: string; record_id?: string; file_path?: string };

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  sources?: SourceRef[];
  owners?: string[];
};

const STEP_STATUS_META: Record<
  StepStatus,
  { label: string; className: string; softClassName: string }
> = {
  not_started: {
    label: 'Not started',
    className: 'border-zinc-700 bg-zinc-900/60 text-zinc-300',
    softClassName: 'border-zinc-800 bg-zinc-950/50 text-zinc-400',
  },
  in_progress: {
    label: 'In progress',
    className: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
    softClassName: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
  },
  completed: {
    label: 'Completed',
    className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
    softClassName: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
  },
};

function normalizeStepStatus(value: StepStatus | string | null | undefined): StepStatus {
  if (value === 'not_started' || value === 'in_progress' || value === 'completed') {
    return value;
  }
  return 'not_started';
}

function resolveStepStatus(step?: Partial<Step>): StepStatus {
  if (!step) return 'not_started';
  const status = normalizeStepStatus(step.status ?? step.progress?.status ?? undefined);
  return status;
}

function riskClass(tier?: string) {
  if (tier === 'high-risk') return 'text-red-400 border-red-400/30 bg-red-400/5';
  if (tier === 'safe') return 'text-emerald-400 border-emerald-400/30 bg-emerald-400/5';
  return 'text-amber-400/90 border-amber-400/25 bg-amber-400/5';
}

function formatSource(s: SourceRef): string {
  if (typeof s === 'string') return s;
  if (s.file_path) return s.file_path;
  const labels: Record<string, string> = {
    graph: 'Knowledge graph evidence',
    github: 'GitHub activity',
    raw: 'Indexed company context',
    codebase_files: 'Indexed repository files',
    ownership: 'Ownership records',
    repositories: 'Connected repositories',
    ramp_plans: 'Ramp plan',
  };
  const src = s.source || 'source';
  return labels[src] || src.replaceAll('_', ' ');
}

function githubBlobUrl(repo: string | null | undefined, path: string | null | undefined, branch = 'HEAD') {
  if (!repo || !path) return null;
  return `https://github.com/${repo}/blob/${encodeURIComponent(branch)}/${path.split('/').map(encodeURIComponent).join('/')}`;
}

function normalizeFiles(files?: FileRef[] | null): NormalizedFile[] {
  if (!Array.isArray(files)) return [];

  return files.flatMap((entry, index) => {
    if (typeof entry === 'string') {
      const value = entry.trim();
      if (!value) return [];
      return [{ key: `${value}#${index}`, label: value, path: value }];
    }

    if (!entry || typeof entry !== 'object') return [];

    const file = entry as {
      path?: string | null;
      file_name?: string | null;
      github_url?: string | null;
      repository_id?: string | null;
    };
    const path = typeof file.path === 'string' ? file.path.trim() : '';
    const fileName = typeof file.file_name === 'string' ? file.file_name.trim() : '';
    const label = path || fileName || `file-${index}`;
    const key = path ? `${path}#${index}` : fileName ? `${fileName}#${index}` : `file-${index}`;

    return [
      {
        key,
        label,
        path: path || fileName || label,
        github_url:
          typeof file.github_url === 'string' && file.github_url.trim() ? file.github_url.trim() : null,
        repository_id: typeof file.repository_id === 'string' ? file.repository_id : null,
      },
    ];
  });
}

function buildRampContext(plan: Plan): string {
  return JSON.stringify({
    schema_version: 1,
    kind: 'ramp_overview',
    plan_id: plan.id || plan.plan_id || null,
    role: plan.role || null,
    title: plan.title || null,
    steps: (plan.steps || []).map((step) => ({
      id: step.id || null,
      order: step.order,
      title: step.title,
      target: {
        type: step.target?.type || null,
        path: step.target?.path || null,
        repo: step.target?.repo || null,
        files: normalizeFiles(step.target?.files).map((file) => ({
          path: file.path,
          label: file.label,
          repository_id: file.repository_id || null,
        })),
      },
      owners: step.owners || [],
    })),
  });
}

export function RampWorkspace({
  plan,
  companyId,
  role,
}: {
  plan: Plan;
  companyId: string;
  role: string;
}) {
  const steps = plan.steps || [];
  const roleKey = (role || plan.role || '').toLowerCase();
  const completedCount = steps.filter(
    (step) => resolveStepStatus(step) === 'completed'
  ).length;
  const totalSteps = steps.length;
  const overallProgress = totalSteps ? Math.round((completedCount / totalSteps) * 100) : 0;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Ask about a step, a path, or who to talk to. Answers stay inside this company.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const [feedbackSummary, setFeedbackSummary] = useState<{
    total: number;
    ratings: Record<string, number>;
    steps: Record<string, Record<string, number>>;
  } | null>(null);
  const planId = plan.id || plan.plan_id || '';
  const chatRequestId = useRef(0);

  useEffect(() => {
    chatRequestId.current += 1;
    setMessages([{
      role: 'assistant',
      content: 'Ask about a step, a path, or who to talk to. Answers stay inside this company.',
    }]);
    setInput('');
    setLoading(false);
  }, [companyId, planId, roleKey]);

  useEffect(() => {
    let active = true;
    setFeedbackSummary(null);
    if (!planId) return;
    fetch(`/api/ramp-plans/${encodeURIComponent(planId)}/feedback-summary?companyId=${encodeURIComponent(companyId)}`)
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));
        if (active && data.summary) setFeedbackSummary(data.summary);
      })
      .catch(() => {
        // Feedback analytics are an optional manager view; do not disrupt the engineer workspace.
      });
    return () => { active = false; };
  }, [companyId, planId]);

  async function send(preset?: string) {
    const q = (preset ?? input).trim();
    if (!q || loading) return;
    const requestId = ++chatRequestId.current;
    if (!preset) setInput('');
    setMessages((m) => [...m, { role: 'user', content: q }]);
    setLoading(true);
    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          company_id: companyId,
          context: buildRampContext(plan),
          conversation_history: [
            ...messages.slice(-8),
            { role: 'user', content: q },
          ],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (requestId !== chatRequestId.current) return;
      if (!res.ok) {
        throw new Error(data.answer || data.error || `Knowledge request failed (${res.status}).`);
      }
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: data.answer || "I don't know yet.",
          sources: data.sources || [],
          owners: data.owners || [],
        },
      ]);
    } catch (error) {
      if (requestId === chatRequestId.current) {
        setMessages((m) => [
          ...m,
          {
            role: 'assistant',
            content: error instanceof Error ? error.message : 'Could not reach the knowledge service. Try again.',
          },
        ]);
      }
    } finally {
      if (requestId === chatRequestId.current) {
        setLoading(false);
        setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      }
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-10">
      <div>
        <header className="mb-10 border-b border-zinc-900 pb-8">
          <p className="text-xs text-zinc-600 uppercase tracking-wide mb-2">
            Ramp
          </p>
          <h1 className="text-4xl font-semibold tracking-tighter">
            {plan.title || `Ramp — ${plan.role}`}
          </h1>
          {plan.employee_name && (
            <p className="text-zinc-500 mt-2">For {plan.employee_name}</p>
          )}
          {plan.meta && (
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
              {typeof plan.meta.module_count === 'number' && (
                <span>{plan.meta.module_count} modules</span>
              )}
              {typeof plan.meta.owner_coverage === 'number' && (
                <span>
                  {Math.round(plan.meta.owner_coverage * 100)}% owner coverage
                </span>
              )}
              {plan.meta.architecture_layers?.length ? (
                <span>{plan.meta.architecture_layers.slice(0, 3).join(' · ')}</span>
              ) : null}
            </div>
          )}
          {totalSteps > 0 && (
            <div className="mt-6 max-w-md">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>
                  {completedCount} / {totalSteps} complete
                </span>
                <span>{overallProgress}%</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-zinc-900 overflow-hidden">
                <div
                  className="h-full rounded-full bg-zinc-200 transition-all duration-200"
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
            </div>
          )}
        </header>

        {feedbackSummary && (
          <section aria-labelledby="ramp-feedback-summary" className="mb-8 border border-zinc-800 bg-zinc-950/50 p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h2 id="ramp-feedback-summary" className="text-sm font-medium text-zinc-100">
                  Step usefulness
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Aggregate feedback from engineers in this company. Individual comments and identities are not shown.
                </p>
              </div>
              <span className="text-xs tabular-nums text-zinc-400">{feedbackSummary.total} responses</span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {([
                ['useful', 'Useful'],
                ['partially_useful', 'Partly useful'],
                ['not_useful', 'Not useful'],
              ] as const).map(([key, label]) => (
                <div key={key} className="border border-zinc-800 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-zinc-600">{label}</p>
                  <p className="mt-1 text-xl tabular-nums text-zinc-100">
                    {feedbackSummary.ratings?.[key] || 0}
                  </p>
                </div>
              ))}
            </div>
            {Object.keys(feedbackSummary.steps || {}).length > 0 && (
              <div className="mt-4 space-y-2">
                {steps.filter((step) => feedbackSummary.steps[String(step.id)]).map((step) => {
                  const counts = feedbackSummary.steps[String(step.id)];
                  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
                  return (
                    <div key={step.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="min-w-0 flex-1 truncate text-zinc-400">{step.title}</span>
                      <span className="shrink-0 tabular-nums text-zinc-500">
                        {counts.useful || 0} useful · {counts.partially_useful || 0} partial · {counts.not_useful || 0} not useful ({total})
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {steps.length === 0 ? (
          <p className="text-zinc-500">
            No steps yet. Sync a repository baseline, then regenerate.
          </p>
        ) : (
          <ol className="space-y-3">
            {steps.map((s) => {
              const href = s.id
                ? `/dashboard/c/${companyId}/ramp/${encodeURIComponent(roleKey)}/step/${s.id}`
                : null;
              const status = resolveStepStatus(s);
              const statusMeta = STEP_STATUS_META[status];
              const stepClass =
                status === 'completed'
                  ? 'border-emerald-500/30 bg-emerald-500/5'
                  : status === 'in_progress'
                    ? 'border-amber-500/30 bg-amber-500/5'
                    : 'border-zinc-800 bg-zinc-950/40';

              return (
                <li
                  key={s.id || s.order}
                  className={`border p-5 transition-colors ${stepClass}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="shrink-0 text-center">
                        <div className="text-[10px] uppercase tracking-wide text-zinc-600">
                          Step
                        </div>
                        <div className="text-sm tabular-nums text-zinc-400">
                          {String(s.order).padStart(2, '0')}
                        </div>
                      </div>
                      <div className="min-w-0">
                        {href ? (
                          <Link href={href} className="group">
                            <h2 className="text-base font-medium tracking-tight text-zinc-100 group-hover:text-white">
                              {s.title}
                            </h2>
                          </Link>
                        ) : (
                          <h2 className="text-base font-medium tracking-tight text-zinc-100">
                            {s.title}
                          </h2>
                        )}
                        {s.target?.path && (
                          <p className="mt-1 text-xs font-mono text-zinc-500 truncate">
                            {s.target.path}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {s.risk_tier && (
                        <span
                          className={`shrink-0 text-[10px] uppercase tracking-wide border px-2 py-0.5 ${riskClass(
                            s.risk_tier
                          )}`}
                        >
                          {s.risk_tier}
                        </span>
                      )}
                      <span
                        className={`shrink-0 text-[10px] uppercase tracking-wide border px-2 py-0.5 ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                  </div>

                  {(s.understand || s.why) && (
                    <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
                      {s.understand || s.why}
                    </p>
                  )}
                  {s.do && (
                    <p className="mt-3 border-l border-zinc-800 pl-3 text-xs leading-relaxed text-zinc-500">
                      <span className="text-zinc-400">Next action: </span>{s.do}
                    </p>
                  )}
                  {(s.implementation_boundary || (s.implementation_branches || []).length > 0) && (
                    <div className="mt-4 border-l border-zinc-800 pl-4">
                      <p className="text-[10px] uppercase tracking-wide text-zinc-600 mb-2">
                        Implementation boundary
                      </p>
                      {s.implementation_boundary && (
                        <div className="space-y-1 text-xs font-mono text-zinc-400">
                          {(s.implementation_boundary.method || s.implementation_boundary.path) && (
                            <p className="text-zinc-300">
                              {[s.implementation_boundary.method, s.implementation_boundary.path].filter(Boolean).join(' ')}
                            </p>
                          )}
                          {s.implementation_boundary.handler && <p>{s.implementation_boundary.handler}</p>}
                          {s.implementation_boundary.handler_file && (
                            <a href={githubBlobUrl(s.target?.repo, s.implementation_boundary.handler_file, s.target?.default_branch || 'HEAD') || undefined} target="_blank" rel="noreferrer" className="block break-all text-zinc-500 underline underline-offset-4 hover:text-zinc-300">
                              {s.implementation_boundary.handler_file}
                            </a>
                          )}
                          {s.implementation_boundary.operation && <p className="text-zinc-500">→ {s.implementation_boundary.operation}</p>}
                          {s.implementation_boundary.call_file && (
                            <a href={githubBlobUrl(s.target?.repo, s.implementation_boundary.call_file, s.target?.default_branch || 'HEAD') || undefined} target="_blank" rel="noreferrer" className="block break-all text-zinc-500 underline underline-offset-4 hover:text-zinc-300">
                              {s.implementation_boundary.call_file}
                            </a>
                          )}
                        </div>
                      )}
                      {s.implementation_boundary?.next_inspection_target && (
                        <p className="mt-2 text-[11px] text-zinc-600">
                          Next: <span className="font-mono text-zinc-500">{s.implementation_boundary.next_inspection_target}</span>
                        </p>
                      )}
                      {(s.implementation_branches || []).length > 0 && (
                        <div className="mt-2 space-y-1 text-xs font-mono text-zinc-500">
                          {(s.implementation_branches || []).map((branch, index) => (
                            <p key={branch.label || index}>
                              {branch.label ? branch.label + ': ' : ''}{branch.operation?.operation || branch.operation?.next_inspection_target || 'branch'}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {normalizeFiles(s.target?.files).length > 0 && (
                    <ul className="mt-3 space-y-1">
                      {normalizeFiles(s.target?.files).slice(0, 4).map((file) => {
                        const content = file.github_url ? (
                          <a
                            href={file.github_url}
                            target="_blank"
                            rel="noreferrer"
                            className="hover:text-zinc-200 underline underline-offset-4"
                          >
                            {file.label}
                          </a>
                        ) : (
                          file.label
                        );

                        return (
                          <li
                            key={file.key}
                            className="text-xs font-mono text-zinc-500 truncate"
                          >
                            {content}
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    {s.owners && s.owners.length > 0 ? (
                      <p className="text-sm text-zinc-300">
                        <span className="text-zinc-600">Ask </span>
                        <span className="font-medium">{s.owners.join(', ')}</span>
                      </p>
                    ) : (
                      <p className="text-xs text-zinc-600">No owner signal</p>
                    )}

                    {href && (
                      <Link
                        href={href}
                        className="text-xs text-zinc-500 hover:text-zinc-300 underline underline-offset-4"
                      >
                        Open step
                      </Link>
                    )}

                    {s.target?.path && (
                      <button
                        type="button"
                        onClick={() =>
                          send(
                            `What should I know about ${s.target?.path} as a ${plan.role || 'new engineer'}?`
                          )
                        }
                        className="text-xs text-zinc-500 hover:text-zinc-300 underline underline-offset-4"
                      >
                        Ask about this step
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <aside
        aria-label="Questions about this ramp"
        className="flex max-h-[min(70vh,640px)] min-w-0 flex-col border border-zinc-800 bg-zinc-950 xl:sticky xl:top-8"
      >
        <div className="px-4 py-3 border-b border-zinc-800 shrink-0">
          <h3 className="text-sm font-medium">Ask</h3>
          <p className="text-xs text-zinc-600 mt-0.5">
            Grounded in this company · abstains when unsure
          </p>
        </div>
        <div
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4"
        >
          {messages.map((m, i) => (
            <div
              key={i}
              className={m.role === 'user' ? 'text-right' : 'text-left'}
            >
              <div
                className={`inline-block max-w-[95%] px-3 py-2 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-white text-black'
                    : 'bg-zinc-900 text-zinc-200'
                }`}
              >
                {m.content}
              </div>
              {m.role === 'assistant' && m.owners && m.owners.length > 0 && (
                <p className="text-[11px] text-zinc-500 mt-1">
                  Owners: {m.owners.join(', ')}
                </p>
              )}
              {m.role === 'assistant' && m.sources && m.sources.length > 0 && (
                <p className="text-[11px] text-zinc-600 mt-0.5 font-mono">
                  {m.sources.slice(0, 4).map(formatSource).join(' · ')}
                </p>
              )}
            </div>
          ))}
          {loading && <p className="text-xs text-zinc-600">Thinking…</p>}
          <div ref={endRef} />
        </div>
        <div className="flex min-w-0 shrink-0 gap-2 border-t border-zinc-800 p-3">
          <label htmlFor="ramp-question" className="sr-only">
            Ask about this ramp
          </label>
          <input
            id="ramp-question"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder="Who owns api?"
            className="kms-input min-w-0 flex-1"
          />
          <button
            type="button"
            disabled={loading || !input.trim()}
            onClick={() => send()}
            className="kms-btn-primary h-auto min-h-10 px-3"
          >
            Send
          </button>
        </div>
      </aside>
    </div>
  );
}
