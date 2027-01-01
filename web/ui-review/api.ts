import {APIRequestContext, expect} from '@playwright/test';
import {join} from 'node:path';

/** Another port and `COMPOSE_PROJECT_NAME` run a second stack next to the first one */
export const BASE_URL = `http://localhost:${process.env['UI_REVIEW_PORT'] ?? 4300}`;
/** The ids of the seeded data */
export const STATE_FILE = join(__dirname, 'output/state.json');
export const ADMIN = {email: 'admin@acme.test', password: 'Passwort1234'};

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

/** Every caller gets its own session, because a refresh token is only valid once */
export async function login(request: APIRequestContext): Promise<Tokens> {
  const response = await request.post(`${BASE_URL}/api/v1/auth/login`, {
    data: {...ADMIN, stayLoggedIn: true, sessionInformation: 'Chrome - 149; OS: macOS'},
  });
  expect(response.ok(), await response.text()).toBe(true);
  return response.json();
}

export function client(request: APIRequestContext, accessToken: string) {
  const headers = {authorization: `Bearer ${accessToken}`};
  const send = async (method: string, path: string, data?: unknown) => {
    const response = await request.fetch(`${BASE_URL}/api/v1${path}`, {method, headers, data});
    const text = await response.text();
    expect(response.ok(), `${method} ${path}: ${response.status()} ${text}`).toBe(true);
    return text ? JSON.parse(text) : undefined;
  };
  return {
    get: (path: string) => send('GET', path),
    post: (path: string, data?: unknown) => send('POST', path, data),
    put: (path: string, data?: unknown) => send('PUT', path, data),
    delete: (path: string) => send('DELETE', path),
  };
}
