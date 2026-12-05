'use client';

import { useEffect, useState } from 'react';

interface Member {
  id: string;
  user_id: string;
  role: 'admin' | 'manager' | 'member';
  is_owner: boolean;
  name?: string;
  email?: string;
}

interface Props {
  companyId: string;
  currentUserId: string;
  canManage: boolean;
}

export default function MemberList({ companyId, currentUserId, canManage }: Props) {
  const [result, setResult] = useState<{
    companyId: string;
    members: Member[];
    error: string;
  } | null>(null);
  const [pendingUserId, setPendingUserId] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;

    const loadMembers = async () => {
      try {
        const response = await fetch(`/api/companies/${encodeURIComponent(companyId)}/members`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to load workspace members.');
        }

        if (active) {
          setResult({
            companyId,
            members: Array.isArray(data.members) ? data.members : [],
            error: '',
          });
        }
      } catch (requestError) {
        if (active) {
          setResult({
            companyId,
            members: [],
            error: requestError instanceof Error
              ? requestError.message
              : 'Failed to load workspace members.',
          });
        }
      }
    };

    void loadMembers();
    return () => {
      active = false;
    };
  }, [companyId]);

  const updateRole = async (userId: string, role: Member['role']) => {
    setPendingUserId(userId);
    setActionError('');
    try {
      const response = await fetch(
        `/api/companies/${encodeURIComponent(companyId)}/members/${encodeURIComponent(userId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role }),
        }
      );
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Unable to update role.');

      setResult((current) => current?.companyId === companyId
        ? { ...current, members: current.members.map((member) =>
            member.user_id === userId ? { ...member, role } : member
          ) }
        : current);
    } catch (requestError) {
      setActionError(requestError instanceof Error ? requestError.message : 'Unable to update role.');
    } finally {
      setPendingUserId('');
    }
  };

  const removeMember = async (member: Member) => {
    const displayName = member.name || member.email || 'this member';
    if (!confirm(`Remove ${displayName} from this workspace? Their account and other workspace access will remain.`)) return;

    setPendingUserId(member.user_id);
    setActionError('');
    try {
      const response = await fetch(
        `/api/companies/${encodeURIComponent(companyId)}/members/${encodeURIComponent(member.user_id)}`,
        { method: 'DELETE' }
      );
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Unable to remove member.');

      setResult((current) => current?.companyId === companyId
        ? { ...current, members: current.members.filter((item) => item.user_id !== member.user_id) }
        : current);
    } catch (requestError) {
      setActionError(requestError instanceof Error ? requestError.message : 'Unable to remove member.');
    } finally {
      setPendingUserId('');
    }
  };

  const loading = result?.companyId !== companyId;
  const members = loading ? [] : result?.members ?? [];
  const error = loading ? '' : result?.error ?? '';

  if (loading) {
    return <p className="text-sm text-zinc-500" role="status">Loading members...</p>;
  }
  if (error) return <p className="text-sm text-red-400" role="alert">{error}</p>;
  if (members.length === 0) {
    return <p className="text-sm text-zinc-500" role="status">No members yet.</p>;
  }

  return (
    <div className="space-y-3">
      {actionError && <p className="text-sm text-red-400" role="alert">{actionError}</p>}
      <ul className="space-y-2">
        {members.map((member) => {
          const protectedMember = member.is_owner || member.user_id === currentUserId;
          const pending = pendingUserId === member.user_id;

          return (
            <li
              key={member.id}
              className="flex flex-col gap-3 border border-zinc-800 bg-zinc-950 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="truncate font-medium text-zinc-200">{member.name || 'User'}</div>
                <div className="truncate text-sm text-zinc-500">{member.email}</div>
                {(member.is_owner || member.user_id === currentUserId) && (
                  <div className="mt-1 text-xs text-zinc-600">
                    {member.is_owner ? 'Workspace owner' : 'You'}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {canManage && !protectedMember ? (
                  <>
                    <label className="sr-only" htmlFor={`member-role-${member.user_id}`}>
                      Role for {member.name || member.email || 'member'}
                    </label>
                    <select
                      id={`member-role-${member.user_id}`}
                      value={member.role}
                      onChange={(event) => void updateRole(member.user_id, event.target.value as Member['role'])}
                      disabled={pending || Boolean(pendingUserId)}
                      className="kms-select py-2"
                    >
                      <option value="member">Member</option>
                      <option value="manager">Manager</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => void removeMember(member)}
                      disabled={pending || Boolean(pendingUserId)}
                      className="min-h-10 text-sm text-red-400 hover:text-red-300 disabled:opacity-50"
                    >
                      {pending ? 'Saving...' : 'Remove'}
                    </button>
                  </>
                ) : (
                  <span className="text-sm capitalize text-zinc-400">{member.role}</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
