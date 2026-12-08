// Fake OpenDisplay bridge: replaces fetch, so tests never touch the network.
export function mockBridge(t, { displays = [], images = {}, onPost } = {}) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (input, init = {}) => {
    const url = String(input);
    calls.push({ url, method: init.method ?? 'GET', body: init.body, headers: init.headers });
    if (url.endsWith('/displays') && !init.method) {
      return Response.json(displays);
    }
    if (init.method === 'POST' && url.includes('/displays/')) {
      onPost?.(url, init);
      return new Response('ok');
    }
    if (images[url]) {
      return new Response(images[url].bytes, { headers: { 'content-type': images[url].type } });
    }
    return new Response('not found', { status: 404 });
  });
  return calls;
}

export const DISPLAYS = [
  { id: 'aa:bb:cc:dd:ee:01', name: 'Kitchen', width: 296, height: 128, battery_percent: 80 },
  { id: 'AABBCCDDEE02', battery_percent: 15 },
];
