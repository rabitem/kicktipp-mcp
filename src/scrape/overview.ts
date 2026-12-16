import { parseHtml } from './html.js';
import type { MatchOverview } from '../domain/types.js';
import { cleanText, looksLikeKickoff } from './text.js';

export function parseOverview(html: string): { spieltagIndex: number | null; matches: MatchOverview[] } {
  const document = parseHtml(html);
  const matches = new Map<number, MatchOverview>();
  let spieltagIndex: number | null = null;

  for (const row of Array.from(document.querySelectorAll('tr[data-url*="tippspielId="]'))) {
    const dataUrl = row.getAttribute('data-url') || '';
    const matchId = Number((dataUrl.match(/tippspielId=([0-9]+)/) || [])[1]);
    if (!Number.isFinite(matchId) || matchId <= 0 || matches.has(matchId)) continue;
    if (spieltagIndex == null) {
      const parsedSpieltag = Number((dataUrl.match(/spieltagIndex=([0-9]+)/) || [])[1]);
      spieltagIndex = Number.isFinite(parsedSpieltag) && parsedSpieltag > 0 ? parsedSpieltag : null;
    }

    const cells = Array.from(row.querySelectorAll('td'));
    const kickoff = cleanText(cells[0]?.textContent ?? '');
    matches.set(matchId, {
      matchId,
      home: cleanText(cells[1]?.textContent ?? ''),
      away: cleanText(cells[2]?.textContent ?? ''),
      kickoff: looksLikeKickoff(kickoff) ? kickoff : null,
    });
  }

  return { spieltagIndex, matches: [...matches.values()] };
}
