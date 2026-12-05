'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/ui/PageHeader';

export default function NewCompanyPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setError('Workspace name must be between 2 and 80 characters.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmedName }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || typeof data.company_id !== 'string') {
        throw new Error(data.error || 'Workspace could not be created.');
      }

      const switchResponse = await fetch('/api/companies/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyId: data.company_id }),
      });

      if (!switchResponse.ok) {
        setError('Workspace was created, but switching failed. You can open it from your workspace list.');
        router.push('/dashboard');
        return;
      }

      router.push(`/dashboard/c/${data.company_id}`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Workspace could not be created.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <PageHeader
        title="Create workspace"
        description="A workspace connects your team, repository, and Ramp onboarding."
      />

      <form onSubmit={handleCreate} className="space-y-4">
        {error && <p className="text-sm text-red-400" role="alert">{error}</p>}

        <div>
          <label className="kms-label" htmlFor="workspace-name">Workspace name</label>
          <input
            id="workspace-name"
            type="text"
            minLength={2}
            maxLength={80}
            autoComplete="organization"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Acme Engineering"
            className="kms-input"
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading || name.trim().length < 2 || name.trim().length > 80}
          className="kms-btn-primary w-full"
        >
          {loading ? 'Creating workspace…' : 'Create workspace'}
        </button>
      </form>
    </div>
  );
}
