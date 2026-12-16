import { parseHtml, textOf } from './html.js';
import type { Community } from '../domain/types.js';
import { cleanText } from './text.js';

const RESERVED = new Set(['assets', 'info', 'manifest.json']);

export function parseCommunities(html: string): Community[] {
  const document = parseHtml(html);
  const communities = new Map<string, Community>();

  for (const element of Array.from(document.querySelectorAll('#kicktipp-content a[href^="/"], .pagecontent a[href^="/"]'))) {
    const href = (element.getAttribute('href') || '').replace(/^\/+|\/+$/g, '');
    if (!href || href.includes('/') || RESERVED.has(href)) continue;
    const name = cleanText(textOf(element.querySelectorAll('.menu-title-mit-tippglocke'))) || cleanText(element.textContent ?? '');
    if (!name) continue;
    communities.set(href, { slug: href, name });
  }

  return [...communities.values()];
}
