import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    {
      error:
        'Workspace invitations are not configured yet. No invitation was accepted or membership changed.',
    },
    { status: 501 }
  );
}
