import { parseHtml, textOf } from './html.js';
import type { Standing } from '../domain/types.js';
import { cleanText } from './text.js';

export function parseStandings(html: string): Standing[] {
  const document = parseHtml(html);
  const standings: Standing[] = [];

  for (const row of Array.from(document.querySelectorAll('table tbody tr'))) {
    const cells = Array.from(row.querySelectorAll('td'));
    if (cells.length < 5) continue;

    const rank = Number.parseInt(cleanText(cells[0]?.textContent ?? '').replace('.', ''), 10);
    const teamCell = row.querySelector('td.mannschaft');
    const team = cleanText(textOf(teamCell?.querySelectorAll('div'))) || cleanText(cells[1]?.textContent ?? '');
    if (!Number.isFinite(rank) || !team) continue;

    const played = numberFromText(cells[2]?.textContent ?? '');
    const points = numberFromText(cells[3]?.textContent ?? '');
    const goals = cleanText(cells[4]?.textContent ?? '').split(':').map((part) => Number.parseInt(part, 10));
    const parsedGoalsFor = goals[0];
    const parsedGoalsAgainst = goals[1];
    const goalsFor = typeof parsedGoalsFor === 'number' && Number.isFinite(parsedGoalsFor) ? parsedGoalsFor : 0;
    const goalsAgainst =
      typeof parsedGoalsAgainst === 'number' && Number.isFinite(parsedGoalsAgainst) ? parsedGoalsAgainst : 0;

    standings.push({
      rank,
      team,
      played,
      points,
      goalsFor,
      goalsAgainst,
      goalDifference: goalsFor - goalsAgainst,
    });
  }

  return dedupeStandings(standings);
}

function numberFromText(text: string): number {
  const parsed = Number.parseInt(cleanText(text), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function dedupeStandings(rows: Standing[]): Standing[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = row.team.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
