import sanitizeHtml from 'sanitize-html';

import {TINY_MCE_SANITIZE_OPTIONS} from './sanitize-html-options';

export const sanitize = (html: string): string => sanitizeHtml(html, TINY_MCE_SANITIZE_OPTIONS);
