const NLP_API_URL = process.env.NLP_API_URL || 'http://localhost:8000';

export class MissingRampAccessTokenError extends Error {
  constructor() {
    super('A verified Supabase access token is required to call the Ramp API.');
    this.name = 'MissingRampAccessTokenError';
  }
}

export async function fetchRampApi(
  path: string,
  {
    accessToken,
    companyId,
    request = {},
  }: {
    accessToken: string | null;
    companyId: string;
    request?: RequestInit;
  },
  fetcher: typeof fetch = fetch
) {
  if (typeof accessToken !== 'string' || accessToken.trim().length === 0) {
    throw new MissingRampAccessTokenError();
  }

  if (!path.startsWith('?') && !path.startsWith('/')) {
    throw new Error('Ramp API path must be relative to a supported Ramp resource.');
  }

  const resource = path.startsWith('/work-sessions') ? 'ramp-work-sessions' : 'ramp-plans';

  const headers = new Headers(request.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  headers.set('X-Company-Id', companyId);

  const resourcePath = resource === 'ramp-work-sessions'
    ? path.slice('/work-sessions'.length)
    : path;

  return fetcher(`${NLP_API_URL.replace(/\\/+$/, '')}/${resource}${resourcePath}`, {
    ...request,
    cache: 'no-store',
    headers,
  });
}
