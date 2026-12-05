// components/ramp/StepWorkspace.tsx
// This component renders the workspace for a specific ramp step within a company's ramp plan.
// It displays the step's title, risk tier, path, owners, key files, checklist items, and evidence.
// It also includes a chat interface that allows users to ask questions about the step, scoped to the step's context.
// The component fetches answers from an external API and displays them in the chat interface.
'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

type StepStatus = 'not_started' | 'in_progress' | 'completed';

type EvidenceProvenance = {
  source_revision?: string;
  source_file?: string;
  line?: number;
  observation?: 'direct' | 'derived' | string;
  call_source_file?: string;
  call_line?: number;
  call_observation?: 'direct' | 'derived' | string;
};

type Evidence = {
  source?: string;
  kind?: 'direct' | 'derived' | string;
  relation_type?: string;
  provenance?: EvidenceProvenance;
  label?: string;
  detail?: string;
  live_status?: 'verified' | 'unverified';
  live_verified_at?: string;
  module_path?: string;
  file_path?: string;
  record_id?: string;
  related_file_path?: string;
  repository_full_name?: string;
  repository_default_branch?: string;
  source_url?: string | null;
  related_source_url?: string | null;
  issue_url?: string;
  issue_number?: number | string;
  acceptance_checks?: string[];
  contributor_name?: string;
  commit_url?: string;
};

type ImplementationBoundary = {
  method?: string | null;
  path?: string | null;
  handler?: string | null;
  handler_file?: string | null;
  receiver_field?: string | null;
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
  summary?: { what?: string | null; how?: string | null; where?: string | null };
  resources?: { type?: string; label?: string; url?: string }[];
  checklist?: { id: string; label: string; done?: boolean }[];
  evidence?: Evidence[];
  implementation_boundary?: ImplementationBoundary | null;
  implementation_branches?: ImplementationBranch[];
  learning?: {
    outcome?: string;
    why_now?: string;
    context?: string;
    help?: { status?: string; message?: string };
    next_transition?: {
      kind?: string;
      title?: string;
      outcome?: string;
      message?: string;
    } | null;
  };
};

type Plan = {
  id?: string;
  plan_id?: string;
  title?: string;
  role?: string;
  employee_name?: string;
  steps?: Step[];
};

type SourceRef = string | { source?: string; record_id?: string; file_path?: string };

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  sources?: SourceRef[];
  owners?: string[];
  confidence?: 'high' | 'medium' | 'low';
  abstain_reason?: string | null;
};

const STEP_STATUS_META: Record<StepStatus, { label: string; className: string }> = {
  not_started: {
    label: 'Not started',
    className: 'border-zinc-700 bg-zinc-900/60 text-zinc-200',
  },
  in_progress: {
    label: 'In progress',
    className: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  },
  completed: {
    label: 'Completed',
    className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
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
  return normalizeStepStatus(step.status ?? step.progress?.status ?? undefined);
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

function githubTreeUrl(repo: string | null | undefined, path: string) {
  if (!repo || !path) return null;
  return `https://github.com/${repo}/tree/HEAD/${path.split('/').map(encodeURIComponent).join('/')}`;
}

function githubBlobUrl(repo: string | null | undefined, path: string, branch = 'HEAD') {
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

function buildStepContext(plan: Plan, step: Step): string {
  return JSON.stringify({
    schema_version: 1,
    kind: 'ramp_step',
    plan_id: plan.id || plan.plan_id || null,
    role: plan.role || null,
    active_step: {
      id: step.id || null,
      order: step.order,
      title: step.title,
      why: step.why || null,
      learning: step.learning || null,
      action: step.do || null,
      verification: step.done_when || null,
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
    },
  });
}

export function StepWorkspace({
  plan,
  step,
  companyId,
  role,
}: {
  plan: Plan;
  step: Step;
  companyId: string;
  role: string;
}) {
  const path = step.target?.path || '';
  const repo = step.target?.repo || null;
  const treeUrl = path ? githubTreeUrl(repo, path) : null;
  const planId = plan.id || plan.plan_id || '';
  const stepId = step.id || String(step.order);
  const initialStatus = resolveStepStatus(step);
  const initialMessage = `Questions stay scoped to this step${path ? ` (${path})` : ''}.`;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: `Questions stay scoped to this step${path ? ` (${path})` : ''}.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<StepStatus>(() => resolveStepStatus(step));
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedbackRating, setFeedbackRating] = useState<'useful' | 'partially_useful' | 'not_useful' | null>(null);
  const [feedbackReason, setFeedbackReason] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const feedbackRequestId = useRef(0);
  const progressRequestId = useRef(0);

  useEffect(() => {
    const requestId = ++feedbackRequestId.current;
    let active = true;
    setFeedbackLoading(true);
    setFeedbackError(null);
    setFeedbackSaved(false);
    setFeedbackSaving(false);
    setFeedbackRating(null);
    setFeedbackReason('');
    fetch(`/api/ramp-plans/${encodeURIComponent(planId)}/steps/${encodeURIComponent(stepId)}/feedback?companyId=${encodeURIComponent(companyId)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || 'Could not load feedback.');
        if (!active || requestId !== feedbackRequestId.current || !data.feedback) return;
        setFeedbackRating(data.feedback.rating || null);
        setFeedbackReason(data.feedback.reason || '');
      })
      .catch((err) => {
        if (active && requestId === feedbackRequestId.current) {
          setFeedbackError(err instanceof Error ? err.message : 'Could not load feedback.');
        }
      })
      .finally(() => {
        if (active && requestId === feedbackRequestId.current) setFeedbackLoading(false);
      });
    return () => { active = false; };
  }, [companyId, planId, stepId]);

  async function saveFeedback() {
    if (!feedbackRating || feedbackSaving) return;
    const requestId = feedbackRequestId.current;
    setFeedbackSaving(true);
    setFeedbackSaved(false);
    setFeedbackError(null);
    try {
      const res = await fetch(
        `/api/ramp-plans/${encodeURIComponent(planId)}/steps/${encodeURIComponent(stepId)}/feedback?companyId=${encodeURIComponent(companyId)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rating: feedbackRating, reason: feedbackReason }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Could not save feedback.');
      if (requestId === feedbackRequestId.current) setFeedbackSaved(true);
    } catch (err) {
      if (requestId === feedbackRequestId.current) {
        setFeedbackError(err instanceof Error ? err.message : 'Could not save feedback.');
      }
    } finally {
      if (requestId === feedbackRequestId.current) setFeedbackSaving(false);
    }
  }
  const endRef = useRef<HTMLDivElement>(null);
  const chatRequestId = useRef(0);

  useEffect(() => {
    chatRequestId.current += 1;
    progressRequestId.current += 1;
    feedbackRequestId.current += 1;
    setMessages([{ role: 'assistant', content: initialMessage }]);
    setInput('');
    setLoading(false);
    setStatus(initialStatus);
    setIsUpdating(false);
    setFeedbackLoading(false);
    setFeedbackSaving(false);
    setError(null);
  }, [companyId, planId, stepId, initialMessage, initialStatus]);

  async function updateStatus(nextStatus: StepStatus) {
    if (isUpdating || !planId) {
      return;
    }

    const requestId = ++progressRequestId.current;
    const previousStatus = status;
    setError(null);
    setStatus(nextStatus);
    setIsUpdating(true);

    try {
      const res = await fetch(
        `/api/ramp-plans/${encodeURIComponent(planId)}/steps/${encodeURIComponent(stepId)}/progress?companyId=${encodeURIComponent(companyId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error || 'Could not update progress');
      }
    } catch (err) {
      if (requestId === progressRequestId.current) {
        setStatus(previousStatus);
        setError(err instanceof Error && err.message ? err.message : 'Could not update progress.');
      }
    } finally {
      if (requestId === progressRequestId.current) setIsUpdating(false);
    }
  }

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
          context: buildStepContext(plan, step),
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
          confidence:
            data.confidence === 'high' ||
            data.confidence === 'medium' ||
            data.confidence === 'low'
              ? data.confidence
              : undefined,
          abstain_reason: data.abstain_reason || null,
        },
      ]);
    } catch (error) {
      if (requestId === chatRequestId.current) {
        setMessages((m) => [
          ...m,
          {
            role: 'assistant',
            content: error instanceof Error ? error.message : 'Could not reach the knowledge service.',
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

  const statusMeta = STEP_STATUS_META[status];
  const suggestedQuestions = [
    'Why do I need to understand this?',
    'Where should I start?',
    'What should I understand before making changes?',
    'What does this code/file do?',
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-10">
      <div>
        <div className="mb-6 flex flex-wrap gap-4 text-xs text-zinc-600">
          <Link
            href={`/dashboard/c/${companyId}/ramp/${encodeURIComponent(role)}`}
            className="hover:text-zinc-400"
          >
            ← Full path
          </Link>
          <span>Step {String(step.order).padStart(2, '0')}</span>
        </div>

        <header className="mb-10 border-b border-zinc-900 pb-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1 className="text-3xl font-semibold tracking-tighter text-zinc-100">
              {step.title}
            </h1>
            {step.risk_tier && (
              <span
                className={`text-[10px] uppercase tracking-wide border px-2 py-0.5 ${riskClass(
                  step.risk_tier
                )}`}
              >
                {step.risk_tier}
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center border px-2.5 py-1 text-[10px] uppercase tracking-wide ${statusMeta.className}`}
            >
              {statusMeta.label}
            </span>
            {status === 'not_started' && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => updateStatus('in_progress')}
                className="bg-white text-black px-3 py-1.5 text-xs font-medium disabled:opacity-40"
              >
                {isUpdating ? 'Updating…' : 'Start step'}
              </button>
            )}
            {status === 'in_progress' && (
              <>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => updateStatus('completed')}
                  className="bg-zinc-100 text-zinc-900 px-3 py-1.5 text-xs font-medium disabled:opacity-40"
                >
                  {isUpdating ? 'Saving…' : 'Mark complete'}
                </button>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => updateStatus('not_started')}
                  className="border border-zinc-700 px-3 py-1.5 text-xs text-zinc-400 hover:border-zinc-500 disabled:opacity-40"
                >
                  Reset to not started
                </button>
              </>
            )}
            {status === 'completed' && (
              <>
                <span className="text-xs text-emerald-200">Completed</span>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => updateStatus('in_progress')}
                  className="border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:border-zinc-500 disabled:opacity-40"
                >
                  Reopen step
                </button>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => updateStatus('not_started')}
                  className="border border-zinc-700 px-3 py-1.5 text-xs text-zinc-400 hover:border-zinc-500 disabled:opacity-40"
                >
                  Reset to not started
                </button>
              </>
            )}
          </div>

          {error && <p className="mt-3 text-xs text-red-400">{error}</p>}

          {path && (
            <p className="mt-3 font-mono text-sm text-zinc-500">
              {treeUrl ? (
                <a
                  href={treeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-zinc-300 underline underline-offset-4"
                >
                  {path}
                </a>
              ) : (
                path
              )}
            </p>
          )}
          {step.why && (
            <p className="mt-4 text-sm text-zinc-400 leading-relaxed max-w-2xl">
              {step.why}
            </p>
          )}
        </header>

        {step.learning && (
          <section aria-label="Learning context" className="mb-10 border border-zinc-800 bg-zinc-950/50 p-5">
            {step.learning.why_now && (
              <div>
                <h2 className="text-sm font-medium text-zinc-100">Why this matters now</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-300">{step.learning.why_now}</p>
              </div>
            )}
            {step.learning.context && (
              <div className={step.learning.why_now ? "mt-5 border-t border-zinc-800 pt-5" : ""}>
                <h2 className="text-sm font-medium text-zinc-100">What to understand</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-300">{step.learning.context}</p>
              </div>
            )}
            {step.learning.help?.message && (
              <div className="mt-5 border-t border-zinc-800 pt-5">
                <h2 className="text-sm font-medium text-zinc-100">Getting help</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">{step.learning.help.message}</p>
              </div>
            )}
            {step.learning.next_transition && (
              <div className="mt-5 border-t border-zinc-800 pt-5">
                <h2 className="text-sm font-medium text-zinc-100">What this unlocks</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-300">
                  {step.learning.next_transition.kind === 'next_outcome'
                    ? `${step.learning.next_transition.title}: ${step.learning.next_transition.outcome}`
                    : step.learning.next_transition.message}
                </p>
              </div>
            )}
          </section>
        )}

        {(step.do || step.done_when) && (
          <section aria-label="Step outcome" className="mb-10 border border-zinc-800 bg-zinc-950/50 p-5">
            {step.do && (
              <div>
                <h2 className="text-sm font-medium text-zinc-100">What to do</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-300">{step.do}</p>
              </div>
            )}
            {step.done_when && (
              <div className={step.do ? "mt-5 border-t border-zinc-800 pt-5" : ""}>
                <h2 className="text-sm font-medium text-zinc-100">How to verify the outcome</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-300">{step.done_when}</p>
              </div>
            )}
            <p className="mt-4 border-t border-zinc-800 pt-3 text-xs text-zinc-600">
              Progress is self-reported. Marking this step complete does not mean KMS independently verified the outcome.
            </p>
          </section>
        )}

        <section aria-labelledby="step-feedback-title" className="mb-10 border border-zinc-800 bg-zinc-950/50 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="step-feedback-title" className="text-sm font-medium text-zinc-100">
                Was this step useful?
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Your feedback helps the team improve future onboarding paths.
              </p>
            </div>
            {feedbackSaved && <span role="status" className="text-xs text-emerald-300">Feedback saved</span>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {([
              ['useful', 'Useful'],
              ['partially_useful', 'Partly useful'],
              ['not_useful', 'Not useful'],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                disabled={feedbackLoading || feedbackSaving}
                aria-pressed={feedbackRating === value}
                onClick={() => { setFeedbackRating(value); setFeedbackSaved(false); }}
                className={`border px-3 py-2 text-xs transition-colors disabled:opacity-50 ${
                  feedbackRating === value
                    ? 'border-zinc-200 bg-zinc-100 text-zinc-950'
                    : 'border-zinc-700 text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <label htmlFor="step-feedback-reason" className="mt-4 block text-xs text-zinc-500">
            What worked or what was missing? <span className="text-zinc-600">(optional)</span>
          </label>
          <textarea
            id="step-feedback-reason"
            maxLength={1000}
            value={feedbackReason}
            onChange={(event) => { setFeedbackReason(event.target.value); setFeedbackSaved(false); }}
            rows={3}
            placeholder="Share a little context to help us improve this step."
            className="kms-input mt-2 w-full resize-y"
            disabled={feedbackLoading || feedbackSaving}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-zinc-600">{feedbackReason.length}/1000</span>
            <button
              type="button"
              onClick={saveFeedback}
              disabled={!feedbackRating || feedbackLoading || feedbackSaving}
              className="kms-btn-primary px-4 py-2 text-xs disabled:opacity-40"
            >
              {feedbackSaving ? 'Saving…' : 'Save feedback'}
            </button>
          </div>
          {feedbackError && <p role="alert" className="mt-3 text-xs text-red-400">{feedbackError}</p>}
        </section>

        <section className="mb-10">
          <h2 className="text-xs uppercase tracking-wide text-zinc-600 mb-3">
            People
          </h2>
          {step.owners && step.owners.length > 0 ? (
            <p className="text-sm text-zinc-200">
              Start with{' '}
              <span className="font-medium">{step.owners.join(', ')}</span>
            </p>
          ) : (
            <p className="text-sm text-zinc-600">
              No confirmed owner for this path yet. Historical contributors, when available, appear in supporting evidence below.
            </p>
          )}
        </section>

        <section className="mb-10">
          <h2 className="text-xs uppercase tracking-wide text-zinc-600 mb-3">
            Key files
          </h2>
          {normalizeFiles(step.target?.files).length === 0 ? (
            <p className="text-sm text-zinc-600">No files attached to this step.</p>
          ) : (
            <ul className="space-y-2">
              {normalizeFiles(step.target?.files).map((file) => {
                const href = file.github_url || (repo ? githubBlobUrl(repo, file.path) : null);
                return (
                  <li key={file.key} className="text-sm font-mono text-zinc-400">
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-zinc-200 underline underline-offset-4"
                      >
                        {file.label}
                      </a>
                    ) : (
                      file.label
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {!repo && path && (
            <p className="mt-3 text-xs text-zinc-600">
              Connect GitHub and set repo on the step to enable deep links.
            </p>
          )}
        </section>

        {(step.checklist || []).length > 0 && (
          <section className="mb-10">
            <h2 className="text-xs uppercase tracking-wide text-zinc-600 mb-3">
              Do
            </h2>
            <ul className="space-y-2">
              {(step.checklist || []).map((c) => (
                <li key={c.id} className="text-sm text-zinc-400">
                  ○ {c.label}
                </li>
              ))}
            </ul>
          </section>
        )}

        {(step.implementation_boundary || (step.implementation_branches || []).length > 0) && (
          <section className="mb-10 border border-zinc-800 bg-zinc-950/50 p-5">
            <h2 className="text-xs uppercase tracking-wide text-zinc-600 mb-4">
              Implementation boundary
            </h2>

            {step.implementation_boundary && (
              <div className="space-y-2 text-sm">
                {step.implementation_boundary.method && step.implementation_boundary.path && (
                  <div className="font-mono text-zinc-200">
                    {step.implementation_boundary.method} {step.implementation_boundary.path}
                  </div>
                )}
                {step.implementation_boundary.handler && (
                  <div className="text-zinc-400">
                    <span className="text-zinc-600">Handler </span>
                    <span className="font-mono text-zinc-300">
                      {step.implementation_boundary.handler}
                    </span>
                    {step.implementation_boundary.handler_file && (
                      <span className="ml-2 text-xs font-mono text-zinc-600">
                        {step.implementation_boundary.handler_file}
                      </span>
                    )}
                  </div>
                )}
                {(step.implementation_boundary.receiver_field || step.implementation_boundary.operation) && (
                  <div className="text-zinc-400">
                    <span className="text-zinc-600">Calls </span>
                    <span className="font-mono text-zinc-300">
                      {[step.implementation_boundary.receiver_field, step.implementation_boundary.operation]
                        .filter(Boolean)
                        .join('.')}
                    </span>
                    {step.implementation_boundary.call_file && (
                      <span className="ml-2 text-xs font-mono text-zinc-600">
                        {step.implementation_boundary.call_file}
                      </span>
                    )}
                  </div>
                )}
                {step.implementation_boundary.next_inspection_target && (
                  <div className="pt-2 border-t border-zinc-900">
                    <span className="text-xs uppercase tracking-wide text-zinc-600">
                      Next inspection
                    </span>
                    <p className="mt-1 font-mono text-sm text-zinc-300">
                      {step.implementation_boundary.next_inspection_target}
                    </p>
                  </div>
                )}
              </div>
            )}

            {(step.implementation_branches || []).length > 0 && (
              <div className={step.implementation_boundary ? 'mt-5 pt-5 border-t border-zinc-900' : ''}>
                <p className="text-xs uppercase tracking-wide text-zinc-600 mb-3">
                  Branches
                </p>
                <div className="space-y-3">
                  {(step.implementation_branches || []).map((branch, index) => (
                    <div key={branch.label || index} className="text-sm">
                      {branch.label && (
                        <p className="text-zinc-400 mb-1">{branch.label}</p>
                      )}
                      {branch.operation && (
                        <p className="font-mono text-zinc-300">
                          {[branch.operation.receiver_field, branch.operation.operation]
                            .filter(Boolean)
                            .join('.')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {(step.evidence || []).length > 0 && (
          <section className="mb-10">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-xs uppercase tracking-wide text-zinc-600">
                Supporting evidence
              </h2>
              <span className="text-[10px] text-zinc-600">
                {(step.evidence || []).length} source{step.evidence?.length === 1 ? '' : 's'}
              </span>
            </div>
            <ul className="space-y-2">
              {(step.evidence || []).map((e, i) => {
                const sourcePath = e.file_path || e.module_path;
                const evidenceRepo = e.repository_full_name || repo;
                const evidenceBranch = e.repository_default_branch || step.target?.default_branch || 'HEAD';
                // Prefer the exact source revision and line anchors emitted by the
                // evidence serializer. Branch-based links are only a fallback for
                // evidence records that do not carry pinned source locations.
                const href = e.source_url || (sourcePath
                  ? githubBlobUrl(evidenceRepo, sourcePath, evidenceBranch)
                  : null);
                const relatedHref = e.related_source_url || (e.related_file_path
                  ? githubBlobUrl(evidenceRepo, e.related_file_path, evidenceBranch)
                  : null);
                const sourceLine = typeof e.provenance?.line === 'number' && e.provenance.line > 0
                  ? e.provenance.line
                  : undefined;
                const relatedLine = typeof e.provenance?.call_line === 'number' && e.provenance.call_line > 0
                  ? e.provenance.call_line
                  : undefined;
                return (
                  <li key={e.record_id || `${e.source || 'evidence'}-${i}`} className="border border-zinc-800 bg-zinc-950/40 px-3 py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-wide text-zinc-500">
                        {e.source || 'Repository evidence'}
                      </span>
                      {e.record_id && (
                        <span className="text-[10px] font-mono text-zinc-700" title={e.record_id}>
                          {e.record_id.slice(0, 12)}
                        </span>
                      )}
                    </div>
                    {e.label && (
                      <p className="mt-1 text-sm text-zinc-200">{e.label}</p>
                    )}
                    {e.relation_type && (
                      <p className="mt-1 text-[10px] uppercase tracking-wide text-zinc-500">
                        {e.relation_type.replaceAll('_', ' ').toLowerCase()}
                        {e.kind && ` · ${e.kind} evidence`}
                      </p>
                    )}
                    {e.detail && (
                      <p className="mt-1 text-xs leading-relaxed text-zinc-500">{e.detail}</p>
                    )}
                    {e.commit_url && (
                      <a href={e.commit_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-zinc-300 underline underline-offset-4 hover:text-white">
                        Open GitHub commit diff
                      </a>
                    )}
                    {e.source === 'github_issue' && (
                      <p className={`mt-1 text-[11px] leading-relaxed ${e.live_status === 'verified' ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {e.live_status === 'verified'
                          ? `Live-checked with GitHub · ${e.live_verified_at || 'recently'} (cached up to 5 min)`
                          : 'Not live-verified — confirm status and assignment before starting'}
                      </p>
                    )}
                    {sourcePath ? (
                      href ? (
                        <a href={href} target="_blank" rel="noreferrer" className="mt-1 block break-all text-xs font-mono text-zinc-300 underline underline-offset-4 hover:text-white">
                          {sourcePath}{sourceLine ? ` · line ${sourceLine}` : ''}
                        </a>
                      ) : (
                        <p className="mt-1 break-all text-xs font-mono text-zinc-400">{sourcePath}</p>
                      )
                    ) : (
                      <p className="mt-1 text-xs text-zinc-600">No source file path attached.</p>
                    )}
                    {e.issue_url && (
                      <a href={e.issue_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-zinc-300 underline underline-offset-4 hover:text-white">
                        Open GitHub issue #{e.issue_number}
                      </a>
                    )}
                    {!!e.acceptance_checks?.length && (
                      <div className="mt-3 border-t border-zinc-800 pt-2">
                        <p className="mb-1 text-[10px] uppercase tracking-wide text-zinc-600">Issue acceptance checks</p>
                        <ul className="space-y-1 text-xs text-zinc-400">
                          {e.acceptance_checks.map((check, checkIndex) => (
                            <li key={checkIndex} className="break-words">• {check.replace(/^[-*+]\s+\[[ xX]\]\s*/, '').replace(/^\d+[.)]\s*/, '')}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {e.related_file_path && (
                      <p className="mt-1 text-xs font-mono">
                        <span className="text-zinc-600">Related: </span>
                        {relatedHref ? (
                          <a href={relatedHref} target="_blank" rel="noreferrer" className="break-all text-zinc-400 underline underline-offset-4 hover:text-white">
                            {e.related_file_path}{relatedLine ? ` · line ${relatedLine}` : ''}
                          </a>
                        ) : (
                          <span className="break-all text-zinc-500">{e.related_file_path}</span>
                        )}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
            {!repo && (
              <p className="mt-2 text-[11px] text-zinc-600">Source paths are shown, but GitHub links are unavailable because this step has no repository reference.</p>
            )}
          </section>
        )}
      </div>

      <aside
        aria-label={`Questions about ${step.title}`}
        className="flex max-h-[min(70vh,640px)] min-w-0 flex-col border border-zinc-800 bg-zinc-950 xl:sticky xl:top-8"
      >
        <div className="px-4 py-3 border-b border-zinc-800 shrink-0">
          <h3 className="text-sm font-medium">Ask about this step</h3>
          <p className="text-xs text-zinc-600 mt-0.5">Scoped context · company only</p>
        </div>
        <div className="p-3 border-b border-zinc-800 shrink-0">
          <div className="mb-3 flex flex-wrap gap-2">
            {suggestedQuestions.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => send(question)}
                disabled={loading}
                className="min-h-10 border border-zinc-800 bg-zinc-950 px-3 py-2 text-left text-xs text-zinc-300 hover:border-zinc-600 disabled:opacity-40"
              >
                {question}
              </button>
            ))}
          </div>
        </div>
        <div
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4"
        >
          {messages.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'text-right' : 'text-left'}>
              <div
                className={`inline-block max-w-[95%] px-3 py-2 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-white text-black'
                    : 'bg-zinc-900 text-zinc-200'
                }`}
              >
                {m.content}
              </div>
              {m.role === 'assistant' && m.abstain_reason && (
                <p className="mt-1 text-[10px] uppercase tracking-wide text-zinc-500">
                  Not enough company evidence
                </p>
              )}
              {m.role === 'assistant' && m.confidence && !m.abstain_reason && (
                <p className="mt-1 text-[10px] uppercase tracking-wide text-zinc-500">
                  {m.confidence.charAt(0).toUpperCase() + m.confidence.slice(1)} confidence
                </p>
              )}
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
          <label htmlFor="step-question" className="sr-only">
            Ask about this step
          </label>
          <input
            id="step-question"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder={path ? `About ${path}…` : 'Ask…'}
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
