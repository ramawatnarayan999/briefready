import type { Item } from './schema';
import { questionTemplates } from './lexicon';

const active = (items: Item[]) => items.filter(item => item.status !== 'missing');
const confirmedOnly = (items: Item[]) => items.filter(item => item.status === 'confirmed');
const label = (item: Item) => item.topic ? item.topic[0].toUpperCase() + item.topic.slice(1) : 'Item';

export function buildBrief(items: Item[]) {
  const confirmed = confirmedOnly(active(items));
  const open = items.filter(item => item.status !== 'confirmed');
  return 'Project brief\n\nConfirmed scope\n' +
    (confirmed.length ? confirmed.map(item => '- ' + label(item) + ': “' + item.quote + '”').join('\n') : 'No confirmed requirements yet.') +
    '\n\nOpen items\n' +
    (open.length ? open.map(item => '- ' + label(item) + ': To be confirmed').join('\n') : 'None identified.') +
    '\n\nDraft for review. Not a contract or quote.';
}

export function buildChecklist(items: Item[]) {
  return {
    confirmed: confirmedOnly(active(items)).map(item => item.quote || item.topic),
    pending: items.filter(item => item.status !== 'confirmed').map(item => item.topic + ': Still to confirm'),
  };
}

export function buildQuestions(items: Item[]) {
  const seen = new Set<string>();
  const unresolved = items
    .filter(item => item.status !== 'confirmed')
    .map(item => {
      const template = questionTemplates.find(([keys]) => keys.some(key => key === item.qkey));
      const topic = template ? template[0][0] : item.qkey === 'user-added' ? `user-${item.id}` : item.qkey;
      const fallbackQuestion = item.qkey === 'user-added' && item.note === 'Added by you'
        ? `Please clarify what is needed for “${item.quote || item.topic}”.`
        : item.status === 'missing'
          ? item.note.replace('Why it matters: ', '')
          : item.note.replace('Open decision: ', '');
      return {
        topic,
        priority: (template?.[1] ?? item.priority) as Item['priority'],
        question: template?.[2] ?? fallbackQuestion,
      };
    })
    .filter(question => !!question.question && !seen.has(question.topic) && !!seen.add(question.topic));
  return unresolved
    .sort((a, b) => ['High', 'Medium', 'Low'].indexOf(a.priority) - ['High', 'Medium', 'Low'].indexOf(b.priority))
    .slice(0, 8);
}
