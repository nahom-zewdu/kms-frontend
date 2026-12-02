'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';

export default function AccountProfileForm({ initialName }: { initialName: string }) {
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
      setError('Name must be between 2 and 80 characters.');
      return;
    }

    setPending(true);
    try {
      const response = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmedName }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Unable to update profile.');

      const updatedName = payload.name || trimmedName;
      setName(updatedName);
      setSavedName(updatedName);
      setSuccess('Profile updated.');
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to update profile.');
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
      <div>
        <label className="kms-label" htmlFor="account-name">Display name</label>
        <input
          id="account-name"
          type="text"
          autoComplete="name"
          minLength={2}
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="kms-input"
          required
        />
      </div>
      {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
      {success && <p className="text-sm text-emerald-400" role="status">{success}</p>}
      <button type="submit" disabled={pending || name.trim() === savedName} className="kms-btn-primary">
        {pending ? 'Saving…' : 'Save profile'}
      </button>
    </form>
  );
}
