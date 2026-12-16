import { parseHtml } from './html.js';
import type { BetFormMatch } from '../domain/types.js';
import { ParseError } from '../errors.js';
import { parseOdds } from './odds.js';
import { cleanText, looksLikeKickoff } from './text.js';

export type ParsedBetForm = {
  fields: Record<string, string>;
  matches: BetFormMatch[];
};

export function parseBetForm(html: string): ParsedBetForm {
  const document = parseHtml(html);
  const root = document.querySelector('form:has(input[name*="heimTipp"], input[id$="_heimTipp"])') ?? document;

  const fields: Record<string, string> = {};
  for (const input of Array.from(root.querySelectorAll('input[type="hidden"]'))) {
    const name = input.getAttribute('name');
    if (!name) continue;
    fields[name] = input.getAttribute('value') || '';
  }

  const table = document.querySelector('#tippabgabeSpiele') ?? root.querySelector('table');
  if (!table) {
    throw new ParseError('Kicktipp bet form table not found', '#tippabgabeSpiele');
  }

  const matches: BetFormMatch[] = [];
  let lastKickoff: string | null = null;

  for (const row of Array.from(table.querySelectorAll('tr'))) {
    const homeInput = row.querySelector('input[name*="heimTipp"], input[id$="_heimTipp"]');
    const awayInput = row.querySelector('input[name*="gastTipp"], input[id$="_gastTipp"]');
    if (!homeInput || !awayInput) continue;

    const cellTexts = Array.from(row.querySelectorAll('td'), (cell) => cleanText(cell.textContent ?? ''));
    const kickoffCell = cellTexts.find(looksLikeKickoff);
    if (kickoffCell) lastKickoff = kickoffCell;

    const names = extractTeamNames(cellTexts);
    const homeName = names.home || (cellTexts[1] ?? '');
    const awayName = names.away || (cellTexts[2] ?? '');
    const inputRef = homeInput.getAttribute('name') || homeInput.getAttribute('id') || '';
    const formIndex = extractFormIndex(inputRef, matches.length);
    const homeValue = scoreInputValue(homeInput.getAttribute('value'));
    const awayValue = scoreInputValue(awayInput.getAttribute('value'));

    matches.push({
      formIndex,
      home: homeName,
      away: awayName,
      kickoff: lastKickoff,
      homeInputName: homeInput.getAttribute('name') || '',
      awayInputName: awayInput.getAttribute('name') || '',
      currentTip: homeValue == null || awayValue == null ? null : { home: homeValue, away: awayValue },
      locked: row.classList.contains('nichttippbar') || row.querySelector('.nichttippbar, input[disabled], input[readonly]') !== null,
      odds: parseOdds(row.innerHTML),
    });
  }

  if (matches.length === 0) {
    throw new ParseError('Kicktipp bet form contains no editable score inputs', 'input[name*="heimTipp"]');
  }

  return { fields, matches };
}

function scoreInputValue(value: string | null): number | null {
  if (value == null || value === '') return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function extractFormIndex(inputRef: string, fallback: number): number {
  const bracket = inputRef.match(/\[(\d+)]/);
  if (bracket) return Number(bracket[1]);
  const anyNumber = inputRef.match(/(\d+)/);
  return anyNumber ? Number(anyNumber[1]) : fallback;
}

function extractTeamNames(cellTexts: string[]): { home: string | null; away: string | null } {
  const candidates = cellTexts.filter((text) => {
    if (!text) return false;
    if (looksLikeKickoff(text)) return false;
    if (/^\d+$/.test(text)) return false;
    if (/^\d+\s*[:\-]\s*\d+$/.test(text)) return false;
    if (/^\d+(?:[,.]\d+)?\s+\d+(?:[,.]\d+)?\s+\d+(?:[,.]\d+)?$/.test(text)) return false;
    return /[A-Za-zÄÖÜäöüß]/.test(text);
  });
  return { home: candidates[0] || null, away: candidates[1] || null };
}
