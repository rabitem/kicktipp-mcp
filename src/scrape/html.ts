import { parseHTML } from 'linkedom';
import { parse, serialize } from 'parse5';

export function parseHtml(html: string): Document {
  // Keep the HTML normalization used by Cheerio, including implied table bodies.
  return parseHTML(serialize(parse(html))).document;
}

export function textOf(nodes: ArrayLike<Node> | undefined): string {
  return nodes ? Array.from(nodes, (node) => node.textContent ?? '').join('') : '';
}
