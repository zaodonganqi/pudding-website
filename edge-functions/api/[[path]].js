const api = 'https://sleepy-doll-api.restless-nh3.com';

export function onRequest({ request }) {
  const { pathname } = new URL(request.url);
  const { method } = request;
  if (pathname === '/api/releases/stable' || pathname === '/api/releases/test') {
    if (method !== 'GET' && method !== 'HEAD') return new Response(null, { status: 405 });
    return fetch(api + pathname, { method });
  }

  if (pathname !== '/api/events') return new Response(null, { status: 404 });
  if (method !== 'POST') return new Response(null, { status: 405 });

  // 只传递统计接口校验所需的请求头，避免将官网域名和 Cookie 带到上游。
  const headers = new Headers();
  for (const name of ['Origin', 'Content-Type']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  return fetch(api + pathname, { method, headers, body: request.body });
}
