'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { FormEvent } from 'react';

type Repository = { id: string; full_name: string };

export function StartWorkSessionForm({
  companyId,
  repositories,
}: {
  companyId: string;
  repositories: Repository[];
}) {
  const router = useRouter();
  const [repository, setRepository] = useState(repositories[0]?.full_name ?? '');
  const [issueNumber, setIssueNumber] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const issue = issueNumber.trim() ? Number(issueNumber) : undefined;
    if (issue !== undefined && (!Number.isSafeInteger(issue) || issue <= 0)) {
      setError('Enter a valid positive GitHub issue number.');
      return;
    }
    if (issue === undefined && (!title.trim() || !description.trim())) {
      setError('A task title and description are required when starting without a GitHub issue.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ramp-work-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: companyId,
          task: {
            repository,
            issue_number: issue,
            title: title.trim(),
            description: description.trim(),
            expected_outcome: expectedOutcome.trim() || undefined,
          },
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success || !data.session?.id) {
        throw new Error(data.detail || data.error || 'Could not start this work session.');
      }
      router.push(
        `/dashboard/c/${encodeURIComponent(companyId)}/ramp/work-sessions/${encodeURIComponent(data.session.id)}`
      );
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not start this work session.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="kms-card space-y-4 p-4 sm:p-5">
      <div>
        <h2 className="text-sm font-medium text-zinc-100">Start with real engineering work</h2>
        <p className="mt-1 text-sm leading-6 text-zinc-500">
          Choose a connected, indexed repository and start from an open GitHub issue or describe the task yourself.
        </p>
      </div>

      <div>
        <label className="kms-label" htmlFor="work-session-repository">Repository</label>
        <select
          id="work-session-repository"
          className="kms-select w-full"
          value={repository}
          disabled={loading}
          onChange={(event) => setRepository(event.target.value)}
          required
        >
          {repositories.map((item) => (
            <option key={item.id} value={item.full_name}>{item.full_name}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="kms-label" htmlFor="work-session-issue">
          GitHub issue number <span className="normal-case tracking-normal">(optional)</span>
        </label>
        <input
          id="work-session-issue"
          className="kms-input"
          type="number"
          min={1}
          step={1}
          value={issueNumber}
          disabled={loading}
          onChange={(event) => setIssueNumber(event.target.value)}
          placeholder="e.g. 42"
        />
        <p className="mt-1 text-xs text-zinc-600">
          When supplied, Ramp verifies the issue with GitHub and uses its current title and description.
        </p>
      </div>

      <div className="grid gap-4">
        <div>
          <label className="kms-label" htmlFor="work-session-title">
            Task title {issueNumber.trim() ? <span className="normal-case tracking-normal">(optional for GitHub issues)</span> : null}
          </label>
          <input
            id="work-session-title"
            className="kms-input"
            value={title}
            maxLength={300}
            disabled={loading}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What needs to change?"
            required={!issueNumber.trim()}
          />
        </div>
        <div>
          <label className="kms-label" htmlFor="work-session-description">
            Task description {issueNumber.trim() ? <span className="normal-case tracking-normal">(optional for GitHub issues)</span> : null}
          </label>
          <textarea
            id="work-session-description"
            className="kms-input min-h-28 resize-y"
            value={description}
            maxLength={12000}
            disabled={loading}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Describe the behavior, bug, or requested change."
            required={!issueNumber.trim()}
          />
        </div>
        <div>
          <label className="kms-label" htmlFor="work-session-outcome">
            Expected outcome <span className="normal-case tracking-normal">(optional)</span>
          </label>
          <textarea
            id="work-session-outcome"
            className="kms-input min-h-20 resize-y"
            value={expectedOutcome}
            maxLength={4000}
            disabled={loading}
            onChange={(event) => setExpectedOutcome(event.target.value)}
            placeholder="What should be true when the task is complete?"
          />
        </div>
      </div>

      {error ? <p role="alert" className="text-sm text-red-400">{error}</p> : null}
      <button type="submit" className="kms-btn-primary" disabled={loading || !repository}>
        {loading ? 'Starting session…' : 'Start work session'}
      </button>
    </form>
  );
}
