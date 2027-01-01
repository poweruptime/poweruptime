export type Kind = 'dashboard' | 'table' | 'info' | 'edit' | 'public';

export interface ReviewPage {
  name: string;
  kind: Kind;
  /** `:name` is replaced with an id from the seed */
  path: string;
  /** Text or element that shows that the data arrived */
  ready: string;
  anonymous?: boolean;
}

const page = (kind: Kind, name: string, path: string, ready: string, more = {}): ReviewPage => ({
  ...{kind, name, path, ready},
  ...more,
});

/** New routes belong here, everything else is generic */
export const PAGES: ReviewPage[] = [
  page('dashboard', 'dashboard-all', '/m', 'text=Active Monitors'),
  page('dashboard', 'dashboard-team', '/t/:team/m', 'text=Active Monitors'),
  page('dashboard', 'dashboard-filter', '/t/:team/m?search.status=DOWN', 'text=Active Monitors'),
  page('dashboard', 'teams', '/t', 'text=Acme Platform'),

  page('table', 'monitor-checks', '/t/:team/m/:monitor?tab=checkResults', 'td'),
  page(
    'table',
    'monitor-checks-all',
    '/t/:team/m/:monitor?tab=checkResults&checks.filter.showDuplicates=true',
    'td',
  ),
  page('table', 'monitor-notifications', '/t/:team/m/:monitor?tab=notifications', 'td'),
  page('table', 'notification-methods', '/t/:team/notification-methods', 'td'),
  page(
    'table',
    'notification-methods-no-results',
    '/t/:team/notification-methods?filter.name=xyz',
    'text=No results',
  ),
  page('table', 'status-pages', '/t/:team/status-pages', 'td'),
  page('table', 'maintenance', '/t/:team/maintenance', 'td'),
  page('table', 'recycle-bin', '/t/:team/recycle-bin?tab=monitors', 'td'),
  page(
    'table',
    'recycle-bin-empty',
    '/t/:team/recycle-bin?tab=statusPages',
    'text=Nothing deleted',
  ),
  page('table', 'instance-users', '/settings/users', 'td'),
  page('table', 'instance-teams', '/settings/teams', 'td'),

  page('info', 'monitor-overview', '/t/:team/m/:monitor', 'text=Uptime'),
  page('info', 'monitor-overview-down', '/t/:team/m/:down', 'text=Uptime'),
  page('info', 'check-result', '/t/:team/m/:down/c/:checkResult/logs', 'text=503'),
  page('info', 'notification', '/t/:team/m/:down/n/:notification', 'text=503'),
  page('info', 'instance-info', '/settings/info', 'main section'),
  page('table', 'profile-sessions', '/profile/sessions', 'td'),
  page('table', 'profile-api-tokens', '/profile/api-tokens', 'main section'),
  page('table', 'team-members', '/t/:team/edit/members', 'td'),
  page('table', 'team-api-tokens', '/t/:team/edit/api-tokens', 'main section'),

  page('edit', 'monitor-new', '/t/:team/new-monitor', 'main form'),
  page('edit', 'monitor-edit', '/t/:team/m/:monitor?tab=settings', 'main form'),
  page('edit', 'notification-method-new', '/t/:team/notification-methods/new', 'main form'),
  page('edit', 'notification-method-edit', '/t/:team/notification-methods/:method', 'main form'),
  page('edit', 'status-page-new', '/t/:team/status-pages/new', 'main form'),
  page('edit', 'status-page-edit', '/t/:team/status-pages/:slug', 'main form'),
  page('edit', 'maintenance-new', '/t/:team/maintenance/new', 'main form'),
  page('edit', 'maintenance-active', '/t/:team/maintenance/:maintenance', 'main form'),
  page('edit', 'team-new', '/t/new', 'main form'),
  page('edit', 'team-edit', '/t/:team/edit', 'main form'),
  page('edit', 'profile', '/profile', 'main form'),
  page('edit', 'profile-security', '/profile/security', 'main form'),
  page('edit', 'instance-settings', '/settings/overview', 'main form'),
  page('edit', 'user-new', '/settings/users/new', 'main form'),
  page('edit', 'user-edit', '/settings/users/:user/edit', 'main form'),

  page('public', 'login', '/auth/login', 'form', {anonymous: true}),
  page('public', 'public-status-page', '/public/s/:slug', 'text=Checkout API', {anonymous: true}),
  page('public', 'public-monitor', '/public/m/:monitor', 'text=Uptime', {anonymous: true}),
];
