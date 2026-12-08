const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

function setup({ platform = 'ios', demo = false, url = 'https://example.test/portal?session=fake' } = {}) {
  const calls = [];
  const hookPath = require.resolve('../hooks/useRapidocPortal.ts');
  const original = Module._load;
  const fake = {
    react: { useRef: value => ({ current: value }), useState: value => [value, () => {}] },
    'react-native': {
      Platform: { OS: platform },
      Alert: { alert: (...args) => calls.push(['alert', ...args]) },
      Linking: { openURL: async link => { calls.push(['external', link]); } },
    },
    'expo-web-browser': { openBrowserAsync: async (link, opts) => { calls.push(['modal', link, opts]); } },
    'expo-router': { useRouter: () => ({ push: name => calls.push(['route', name]) }) },
    '@/lib/api/client': { ApiError: class ApiError extends Error {} },
    '@/lib/api/rapidoc': { getRapidocUrl: async () => ({ url, demo }) },
  };
  delete require.cache[hookPath];
  try {
    Module._load = function (request, ...args) {
      return Object.hasOwn(fake, request) ? fake[request] : original.call(this, request, ...args);
    };
    return { calls, open: require(hookPath).useRapidocPortal('fake-token').openPortal };
  } finally {
    Module._load = original;
    delete require.cache[hookPath];
  }
}

test('iOS opens the Rapidoc queue in the in-app modal, preserving the URL', async () => {
  const { calls, open } = setup();
  await open('queue');
  assert.deepEqual(calls, [['modal', 'https://example.test/portal?session=fake', { dismissButtonStyle: 'close' }]]);
});

test('demo opens the simulated room without a browser', async () => {
  const { calls, open } = setup({ demo: true });
  await open('queue');
  assert.deepEqual(calls, [['route', '/telemedicina-demo']]);
});

test('iOS refuses a non-HTTPS portal without falling back to an external browser', async () => {
  const { calls, open } = setup({ url: 'http://example.test/portal' });
  await open('queue');
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], 'alert');
});

test('Android keeps the current navigation behavior', async () => {
  const { calls, open } = setup({ platform: 'android' });
  await open('queue');
  assert.deepEqual(calls, [['external', 'https://example.test/portal?session=fake']]);
});
