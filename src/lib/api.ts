import { analyse } from './analyser';
import { ItemsSchema } from './schema';
import { validateItems } from './validate';

const API_TIMEOUT_MS = 25000;

export async function analyseRequest(text: string): Promise<{ items: ReturnType<typeof analyse>; notice: string }> {
  const url = import.meta.env.VITE_API_URL;
  if (url) {
    const controller = new AbortController();
    const timer = globalThis.setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    try {
      const response = await fetch(url.replace(/\/$/, '') + '/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('API status ' + response.status);
      const data: unknown = await response.json();
      const raw = Array.isArray(data)
        ? data
        : data && typeof data === 'object' && 'items' in data
          ? (data as { items: unknown }).items
          : null;
      const serverNotice =
        data && typeof data === 'object' && 'notice' in data && typeof (data as { notice: unknown }).notice === 'string'
          ? (data as { notice: string }).notice.trim()
          : '';
      const parsed = ItemsSchema.safeParse(raw);
      if (!parsed.success) throw new Error('Invalid API response shape');
      const normalized = parsed.data;
      const valid = validateItems(normalized, text);
      const dropped = normalized.length - valid.length;
      const dropNotice = dropped
        ? `${dropped} ${dropped === 1 ? 'item' : 'items'} from the server ${dropped === 1 ? 'was' : 'were'} dropped because ${dropped === 1 ? 'its quote was' : 'their quotes were'} not in your text.`
        : '';
      // An empty or entirely evidence-invalid payload is not useful analysis.
      // Keep the drop count visible, but fall back to local rules rather than
      // presenting a blank review as if the server had successfully analysed it.
      if (valid.length === 0 && (normalized.length === 0 || dropped === normalized.length)) {
        return {
          items: analyse(text),
          notice: [dropNotice, 'The server response was unusable. Showing local rules-only analysis instead.'].filter(Boolean).join(' '),
        };
      }
      return {
        items: valid.map(item => ({ ...item, source: item.source || 'server' })),
        notice: [serverNotice, dropNotice].filter(Boolean).join(' '),
      };
    } catch {
      return { items: analyse(text), notice: 'The server response was unusable. Showing local rules-only analysis instead.' };
    } finally {
      globalThis.clearTimeout(timer);
    }
  }
  return { items: analyse(text), notice: '' };
}
