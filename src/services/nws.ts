import { NwsDiscussionInfo } from '../types/weather';

const NWS_AFD_LIST_URL = 'https://api.weather.gov/products/types/AFD/locations/PQR';

function cleanAfdText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\n{2,}/g, '§§')
    .replace(/\n/g, ' ')
    .replace(/§§/g, '\n\n')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export async function fetchNwsPortlandDiscussion(): Promise<NwsDiscussionInfo | null> {
  try {
    const listRes = await fetch(NWS_AFD_LIST_URL, {
      headers: { Accept: 'application/geo+json' },
    });
    if (!listRes.ok) return null;
    const listJson = await listRes.json();
    const latest = listJson?.['@graph']?.[0];
    if (!latest?.['@id']) return null;

    const prodRes = await fetch(latest['@id'], {
      headers: { Accept: 'application/geo+json' },
    });
    if (!prodRes.ok) return null;
    const prodJson = await prodRes.json();
    const text: string = prodJson?.productText ?? '';
    if (!text) return null;

    // Extract .SYNOPSIS... or .SHORT TERM...
    const synopsisMatch =
      text.match(/\.SYNOPSIS\.\.\.([\s\S]*?)(?:&&|\.\w+\s*\w*\.\.\.)/i) ??
      text.match(/\.SHORT TERM\.\.\.([\s\S]*?)(?:&&|\.\w+\s*\w*\.\.\.)/i);

    const longTermMatch = text.match(/\.LONG TERM\.\.\.([\s\S]*?)(?:&&|\.\w+\s*\w*\.\.\.)/i);

    const synopsisExcerpt = synopsisMatch
      ? cleanAfdText(synopsisMatch[1]).slice(0, 460)
      : cleanAfdText(text.slice(0, 460));

    // Search LONG TERM or full text for snow / freezing / east wind / Christmas mentions
    const fullClean = cleanAfdText(longTermMatch ? longTermMatch[1] : text);
    const sentences = fullClean.split(/(?<=[.!?])\s+/);
    const winterSentences = sentences.filter((s) =>
      /\b(snow|snow\s*level|freezing|east\s*wind|gorge|christmas|holiday|arctic|frost|32|mix)\b/i.test(
        s
      )
    );

    const holidayMentionExcerpt =
      winterSentences.length > 0 ? winterSentences.slice(0, 3).join(' ').slice(0, 520) : null;

    return {
      issuedAtIso: prodJson?.issuanceTime ?? latest?.issuanceTime ?? null,
      office: 'NWS Portland, OR (KPQR)',
      synopsisExcerpt,
      holidayMentionExcerpt,
      sourceUrl: 'https://forecast.weather.gov/product.php?site=PQR&issuedby=PQR&product=AFD',
    };
  } catch {
    return null;
  }
}
