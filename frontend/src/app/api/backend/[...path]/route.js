/**
 * Passes browser requests to the backend. The browser only ever talks to this site,
 * so the admin cookie stays first-party and the backend address stays private.
 */
const API = (process.env.API_URL || 'http://localhost:5000').replace(/\/$/, '');
const PASS_ON = ['content-type', 'user-agent', 'cookie', 'x-requested-with', 'accept'];

async function forward(request, { params }) {
  const { path } = await params;
  const { search } = new URL(request.url);
  const headers = new Headers({
    'x-proxy-secret': process.env.PROXY_SECRET ?? '',
    'x-client-ip': (request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0].trim()
  });
  for (const name of PASS_ON) if (request.headers.has(name)) headers.set(name, request.headers.get(name));

  let response;
  try {
    response = await fetch(`${API}/api/v1/${path.map(encodeURIComponent).join('/')}${search}`, {
      method: request.method,
      headers,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(),
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(280_000)
    });
  } catch {
    return Response.json({ error: { message: 'The server is not responding. It may be starting up, so try again in a minute' } }, { status: 503 });
  }
  const out = new Headers({ 'cache-control': 'no-store' });
  if (response.headers.has('content-type')) out.set('content-type', response.headers.get('content-type'));
  for (const cookie of response.headers.getSetCookie()) out.append('set-cookie', cookie);
  return new Response(response.status === 204 ? null : response.body, { status: response.status, headers: out });
}

export const maxDuration = 300;
export { forward as GET, forward as POST, forward as PUT, forward as DELETE };
