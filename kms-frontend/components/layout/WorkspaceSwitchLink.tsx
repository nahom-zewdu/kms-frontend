'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';

interface Props {
  companyId: string;
  href: string;
  className?: string;
  title?: string;
  ariaLabel?: string;
  ariaCurrent?: 'page' | undefined;
  onNavigate?: () => void;
  children: ReactNode;
}

export function WorkspaceSwitchLink({
  companyId,
  href,
  className,
  title,
  ariaLabel,
  ariaCurrent,
  onNavigate,
  children,
}: Props) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const handleClick = async (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    if (pending) return;

    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/companies/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyId }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || 'Could not switch workspace.');
      }

      onNavigate?.();
      router.push(href);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not switch workspace.');
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <Link
        href={href}
        onClick={handleClick}
        title={title}
        aria-label={ariaLabel}
        aria-current={ariaCurrent}
        aria-busy={pending || undefined}
        className={className}
      >
        {children}
      </Link>
      {error && <p className="px-3 py-1 text-xs text-red-400" role="alert">{error}</p>}
    </>
  );
}
