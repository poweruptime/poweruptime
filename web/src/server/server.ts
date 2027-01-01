import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';

import express, {type Request, type Response} from 'express';
import {createProxyMiddleware} from 'http-proxy-middleware';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

import {BACKEND_API_URL, environment} from '@app/util';

import og from './og';
import sanitize from './sanitize-html';

// ng serve builds in memory and skips the production critical CSS hash step.
declare const PU_DEV_SERVER: boolean;

const allowedHostsSet = new Set(['127.0.0.1', '127.0.0.1:4200', 'localhost:4200', 'localhost']);

const PU_HOST = process.env['POWERUPTIME_HOST'];
const DOMAIN_NAMES = process.env['DOMAIN_NAMES'];

if (PU_HOST) {
  allowedHostsSet.add(PU_HOST);
}

if (DOMAIN_NAMES) {
  [...DOMAIN_NAMES.matchAll(/Host\(`([^`]+)`\)/g)]
    .map((match) => match[1])
    .forEach((host) => allowedHostsSet.add(host));
}

const allowedHosts = [...allowedHostsSet];
const trustedProxyHeaders = [
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-port',
  'x-forwarded-proto',
  'x-forwarded-prefix',
  'x-forwarded-server',
] as const;
const appEngine = new AngularNodeAppEngine({
  allowedHosts,
  trustProxyHeaders: trustedProxyHeaders,
});

console.info(
  [
    '#  poweruptime',
    `├─ Version:      ${environment.version}`,
    `├─ Channel:      ${environment.channel}`,
    `├─ Production:   ${environment.production ? 'yes' : 'no'}`,
    `├─ Backend host: ${environment.backendHost}`,
    `└─ Allowed hosts:`,
    ...allowedHosts.map((host, index) => {
      const prefix = index === allowedHosts.length - 1 ? '   └─' : '   ├─';
      return `${prefix} ${host}`;
    }),
  ].join('\n'),
);

function webPolicy(criticalCssHash: string, nonce?: string) {
  return [
    "default-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    `script-src 'self'${criticalCssHash}` + (nonce ? ` 'nonce-${nonce}'` : ''),
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "connect-src 'self'",
    "manifest-src 'self'",
    "frame-src 'self'", // TinyMCE
    "worker-src 'none'", // Otherwise falls back to script-src.
  ].join('; ');
}

export async function app() {
  const server = express();

  const serverDistFolder = dirname(fileURLToPath(import.meta.url));
  const browserDistFolder = resolve(serverDistFolder, '../browser');
  const criticalCssHash =
    environment.production && !PU_DEV_SERVER
      ? ` 'sha256-${await readFile(resolve(serverDistFolder, 'critical-css.sha256'), 'utf8')}'`
      : '';
  const logLevel = process.env['LOG_LEVEL'];

  server.use(
    '/api',
    createProxyMiddleware({
      target: environment.backendHost + BACKEND_API_URL,
      changeOrigin: true,
      on: {
        // Whoever connects to this server can send any X-Forwarded-For. The backend reads it from the end, so the
        // address of the connection has to be there, like every proxy adds it.
        proxyReq: (proxyReq, req) => {
          const forwardedFor = [
            req.headers['x-forwarded-for'] ?? [],
            req.socket.remoteAddress ?? [],
          ];
          proxyReq.setHeader(
            'x-forwarded-for',
            forwardedFor
              .flat()
              .map((address) => address.replace('::ffff:', ''))
              .join(', '),
          );
        },
      },
      logger: logLevel === 'DEBUG' ? console : undefined,
    }),
  );

  server.use((_req, res, next) => {
    res.setHeader('Content-Security-Policy', webPolicy(criticalCssHash));
    next();
  });

  server.use('/bff/v1/og', og);

  server.use(express.json());
  server.use('/bff/v1/sanitize', sanitize);

  server.use(
    express.static(browserDistFolder, {
      setHeaders: (res, pathName) => {
        if (pathName.endsWith('/assets/theme.js')) {
          res.setHeader('Cache-Control', 'no-cache');
        } else if (/index\.html$/.test(pathName)) {
          res.setHeader(
            'Cache-Control',
            'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
          );
        } else if (/\.json$/.test(pathName)) {
          res.setHeader(
            'Cache-Control',
            'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
          );
        } else if (/\.(css|js)$/.test(pathName)) {
          res.setHeader('Cache-Control', 'public, max-age=31449600');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=259200');
        }
      },
    }),
  );

  server.all(/.*/, async (req: Request, res: Response) => {
    try {
      const nonce = randomBytes(32).toString('base64');
      const response = await appEngine.handle(req, {server: 'express', nonce});

      if (response) {
        if (response.headers.get('content-type')?.startsWith('text/html')) {
          response.headers.set('Content-Security-Policy', webPolicy(criticalCssHash, nonce));
          response.headers.set('Cache-Control', 'no-store');
        }
        await writeResponseToNodeResponse(response, res);
      } else {
        res.status(404).end();
      }
    } catch (err) {
      console.error(err);
      res.status(500).send(err);
    }
  });

  return server;
}

if (isMainModule(import.meta.url)) {
  (async () => {
    const host = process.env['HOST'] ?? '0.0.0.0';
    const ports = [4200, 80];

    await Promise.all(
      ports.map(async (port) => {
        const server = await app();
        try {
          server.listen(port, host, () => {
            console.log(`Listening on http://${host}:${port}`);
          });
        } catch (err) {
          console.error(`Failed to start server on port ${port}:`, err);
        }
      }),
    );
  })();
}

let requestApp: ReturnType<typeof app> | undefined;

export const reqHandler = createNodeRequestHandler(async (req, res) => {
  const server = await (requestApp ??= app());
  server(req, res);
});
