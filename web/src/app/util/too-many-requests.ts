import {HttpErrorResponse} from '@angular/common/http';

/** Whether the backend refused the request because of its rate limit. */
export const isTooManyRequests = (error: unknown): boolean =>
  error instanceof HttpErrorResponse && error.status === 429;
