'use client';

import Link from 'next/link';

interface Section {
  title: string;
  content: unknown;
}

interface PlaybookViewerProps {
  playbook: {
    title: string;
    welcome_message: string;
    sections: Section[];
  };
  role: string;
  companyId?: string;
}

function renderSectionContent(content: unknown) {
  if (typeof content === 'string') return content;
  if (content === null || content === undefined) return 'No content available.';
  return JSON.stringify(content, null, 2);
}

export function PlaybookViewer({ playbook, role, companyId }: PlaybookViewerProps) {
  const backHref = companyId
    ? `/dashboard/c/${encodeURIComponent(companyId)}/playbooks`
    : '/dashboard';

  return (
    <main className="min-h-dvh bg-[#0a0a0a] text-zinc-100">
      <header className="border-b border-zinc-800 bg-[#080808]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <Link href={backHref} className="text-xs text-zinc-500 transition hover:text-zinc-200">
              ← Back to workspace
            </Link>
            <div className="mt-3 text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-600">
              Legacy playbook · {role.replaceAll('-', ' ')}
            </div>
            <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {playbook.title}
            </h1>
          </div>
          <span className="border border-zinc-800 px-2.5 py-1 text-xs text-zinc-500">
            Read only
          </span>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-8 lg:py-12">
        <aside className="lg:sticky lg:top-8 lg:self-start">
          <h2 className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-zinc-600">
            Contents
          </h2>
          <nav aria-label="Playbook sections" className="space-y-1">
            {playbook.sections.map((section, index) => (
              <a
                key={index}
                href={`#section-${index}`}
                className="block break-words border-l border-zinc-800 px-3 py-2 text-sm text-zinc-500 transition hover:border-zinc-500 hover:text-zinc-200"
              >
                {section.title}
              </a>
            ))}
          </nav>
        </aside>

        <div className="min-w-0">
          {playbook.welcome_message && (
            <section className="mb-8 border border-zinc-800 bg-zinc-950/60 p-5 sm:p-6">
              <p className="whitespace-pre-wrap break-words text-sm leading-7 text-zinc-300">
                {playbook.welcome_message}
              </p>
            </section>
          )}

          {playbook.sections.map((section, index) => (
            <section
              key={index}
              id={`section-${index}`}
              className="mb-6 scroll-mt-8 border border-zinc-900 bg-[#0b0b0b] p-5 sm:p-7"
            >
              <h2 className="mb-4 break-words border-l-2 border-zinc-700 pl-4 text-xl font-semibold tracking-tight text-white">
                {section.title}
              </h2>
              <div className="whitespace-pre-wrap break-words text-sm leading-7 text-zinc-300">
                {renderSectionContent(section.content)}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
