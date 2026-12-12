import type { Item } from './schema';

export function validateItems(items: Item[], text: string): Item[] {
  return items.filter(item => {
    if (item.status === 'missing') return item.quote === null && item.start === null && item.end === null;
    return typeof item.quote === 'string' &&
      Number.isInteger(item.start) &&
      Number.isInteger(item.end) &&
      (item.start as number) >= 0 &&
      (item.end as number) > (item.start as number) &&
      (item.end as number) <= text.length &&
      text.slice(item.start as number, item.end as number) === item.quote;
  });
}
