import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { onTestFinished } from 'vitest';
import { startApi } from './api.js';

export async function startBrowser(initialTime?: string) {
  const api = await startApi(initialTime);
  const apiUrl = await api.url;
  const root = resolve(import.meta.dirname, '../../../web');
  const web = await createServer({
    root,
    envDir: false,
    configLoader: 'native',
    cacheDir: resolve(
      root,
      `node_modules/.vite-browser-${process.env.VITEST_POOL_ID}`,
    ),
    plugins: [
      {
        name: 'test-api-port',
        configResolved(config) {
          const proxy = config.server.proxy?.['/api/v1'];
          if (
            typeof proxy !== 'object' ||
            proxy.target !== 'http://127.0.0.1:3100'
          ) {
            throw new Error('Expected the local API proxy');
          }
          proxy.target = apiUrl;
        },
      },
    ],
    server: {
      host: '127.0.0.1',
      port: 0,
      hmr: false,
      watch: null,
    },
  });
  onTestFinished(() => web.close());
  await web.listen();
  const baseURL = web.resolvedUrls!.local[0];
  api.setWebOrigin(new URL(baseURL).origin);

  const browser = await chromium.launch({ channel: 'chrome' });
  onTestFinished(() => browser.close());
  const page = await browser.newPage({ baseURL, timezoneId: 'Europe/Moscow' });
  page.setDefaultTimeout(10_000);
  await page.clock.setFixedTime(new Date(api.now));
  return { api, page, browser, baseURL };
}
