'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';

export default function WorkspaceNameForm({
  companyId,
  initialName,
}: {
  companyId: string;
  initialName: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [savedName, setSavedName] = useState(initialName);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setError('Workspace name must be between 2 and 80 characters.');
      return;
    }
    if (trimmedName === savedName) return;

    setPending(true);
    try {
      const response = await fetch(`/api/companies/${encodeURIComponent(companyId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmedName }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Unable to rename workspace.');

      const updatedName = payload.name || trimmedName;
      setName(updatedName);
      setSavedName(updatedName);
      setSuccess('Workspace name updated.');
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to rename workspace.');
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
      <div>
        <label className="kms-label" htmlFor="workspace-name">Workspace name</label>
        <input
          id="workspace-name"
          type="text"
          minLength={2}
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="kms-input"
          required
        />
        <p className="mt-1.5 text-xs text-zinc-600">Shown in navigation and workspace overview.</p>
      </div>
      {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
      {success && <p className="text-sm text-emerald-400" role="status">{success}</p>}
      <button
        type="submit"
        disabled={pending || name.trim() === savedName}
        className="kms-btn-primary"
      >
        {pending ? 'Saving…' : 'Save workspace'}
      </button>
    </form>
  );
}
