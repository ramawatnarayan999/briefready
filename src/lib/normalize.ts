export const MAX_REQUEST_LENGTH = 6000;

export function normalizeRequest(value: string): { text: string; clipped: boolean } {
  const normalized = value.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');
  return { text: normalized.slice(0, MAX_REQUEST_LENGTH), clipped: normalized.length > MAX_REQUEST_LENGTH };
}
