'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';

export default function AccountPasswordForm() {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (password.length < 12) {
      setError('Use at least 12 characters for your new password.');
      return;
    }
    if (password !== confirmation) {
      setError('The passwords do not match.');
      return;
    }

    setPending(true);
    try {
      const response = await fetch('/api/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Password could not be updated.');

      setPassword('');
      setConfirmation('');
      setSuccess('Password updated.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Password could not be updated.');
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
      <div>
        <label className="kms-label" htmlFor="new-password">New password</label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="kms-input"
          required
        />
      </div>
      <div>
        <label className="kms-label" htmlFor="confirm-password">Confirm new password</label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          className="kms-input"
          required
        />
      </div>
      {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
      {success && <p className="text-sm text-emerald-400" role="status">{success}</p>}
      <button
        type="submit"
        disabled={pending || password.length < 12 || !confirmation}
        className="kms-btn-primary"
      >
        {pending ? 'Updating password…' : 'Update password'}
      </button>
    </form>
  );
}
