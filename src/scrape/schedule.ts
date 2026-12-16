import { parseHtml, textOf } from './html.js';
import type { Fixture } from '../domain/types.js';
import { cleanText, looksLikeKickoff, parseScoreText } from './text.js';

export function parseSchedule(html: string): Fixture[] {
  const document = parseHtml(html);
  const fixtures = new Map<number, Fixture>();

  for (const row of Array.from(document.querySelectorAll('tr[data-url*="tippspielId="]'))) {
    const dataUrl = row.getAttribute('data-url') || '';
    const matchId = Number((dataUrl.match(/tippspielId=([0-9]+)/) || [])[1]);
    if (!Number.isFinite(matchId) || matchId <= 0 || fixtures.has(matchId)) continue;

    const cells = Array.from(row.querySelectorAll('td'));
    const kickoff = cleanText(cells[0]?.textContent ?? '');
    const tipDeadline = cleanText(cells[1]?.textContent ?? '');
    const home = cleanText(cells[2]?.textContent ?? '') || cleanText(cells[1]?.textContent ?? '');
    const away = cleanText(cells[3]?.textContent ?? '') || cleanText(cells[2]?.textContent ?? '');
    const resultCell = cells[4];
    const homeText = cleanText(textOf(resultCell?.querySelectorAll('.kicktipp-heim')));
    const awayText = cleanText(textOf(resultCell?.querySelectorAll('.kicktipp-gast')));
    const homeScore = /^\d+$/.test(homeText) ? Number(homeText) : null;
    const awayScore = /^\d+$/.test(awayText) ? Number(awayText) : null;
    const scoreFromSpans = homeScore == null || awayScore == null ? null : { home: homeScore, away: awayScore };
    const fallbackScore = parseScoreText(cleanText(resultCell?.textContent ?? ''));

    fixtures.set(matchId, {
      matchId,
      home,
      away,
      kickoff: looksLikeKickoff(kickoff) ? kickoff : null,
      tipDeadline: looksLikeKickoff(tipDeadline) ? tipDeadline : null,
      result: scoreFromSpans || fallbackScore,
      scoringRuleText: cleanText(cells[5]?.textContent ?? '') || null,
    });
  }

  return [...fixtures.values()];
}
