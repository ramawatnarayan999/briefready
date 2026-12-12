import * as chrono from 'chrono-node';
import type { Item } from './schema';
import { vague, features, missingTopics } from './lexicon';
import { validateItems } from './validate';

const NEGATION_RE = /(?:^|[.!?;,\n])\s*[^.!?;,\n]{0,60}\b(?:no|not|without|don['’]?t|do not|won['’]?t|never|exclude|excluding)\s+(?:\w+\s+){0,2}$/i;

function isNegated(text: string, start: number): boolean {
  return NEGATION_RE.test(text.slice(Math.max(0, start - 80), start));
}

export function analyse(original: string): Item[] {
  const signature = /(?:^|\n)\s*(?:regards[,!]?|best[,!]|best regards[,!]?|kind regards[,!]?|sent from my |on .{3,100} wrote:|-----original message-----|from:|>\s*[a-zA-Z])/im.exec(original);
  const text = signature ? original.slice(0, signature.index) : original;
  const out: Item[] = [];
  let seq = 0;
  const add = (status: 'confirmed' | 'unclear', start: number, end: number, topic: string, note = '', qkey = topic, priority: 'High' | 'Medium' | 'Low' = 'High', rule = topic) => {
    if (start < 0 || end <= start || out.some(item => item.quote && start < (item.end ?? 0) && end > (item.start ?? 0))) return;
    out.push({ id: 'i' + (++seq), status, topic, quote: text.slice(start, end), start, end, note, qkey, priority, source: rule + ' rule' });
  };
  const scan = (re: RegExp, topic: string, note = '', qkey = topic, priority: 'High' | 'Medium' | 'Low' = 'High', rule = topic, checkNegation = false) => {
    re.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = re.exec(text))) {
      if (checkNegation && isNegated(text, match.index)) continue;
      add('confirmed', match.index, match.index + match[0].length, topic, note, qkey, priority, rule);
    }
  };

  scan(/\b(?:I['’]?ll|I will|we['’]?ll|we will)\s+(?:send|provide|supply|write|create|handle|manage|deliver)\b[^.!?;,]{0,65}\b(?:logo|photos?|images?|copy|content|assets?|text)\b[^.!?;,]{0,30}/ig, 'content owner', 'Content ownership is stated; confirm exact assets and approval.', 'content', 'High', 'content ownership');
  scan(/\b(?:I['’]?ll|I will|we['’]?ll|we will)\s+(?:send|provide|supply|write|create|handle|manage|deliver)\b[^.!?;,]{0,65}/ig, 'responsibility', 'Responsibility stated; confirm ownership and scope.');
  scan(/\byou(?:['’]ll| will)\s+(?:write|provide|supply|create|handle|manage|deliver)\b[^.!?;,]{0,65}\b(?:logo|photos?|images?|copy|content|assets?|text)\b[^.!?;,]{0,30}/ig, 'content owner', 'Content ownership is stated; confirm exact assets and approval.', 'content', 'High', 'content ownership');
  scan(/\byou(?:['’]ll| will)\s+(?:write|provide|supply|create|handle|manage|deliver)\b[^.!?;,]{0,65}/ig, 'responsibility', 'Responsibility stated; confirm ownership and scope.');
  scan(/\b(?:e-commerce|ecommerce)\s+(?:website|site|store)\b|\b(?:website|web app|mobile app|landing page|site|shop|store|logo|dashboard)\b/ig, 'deliverable', '', 'deliverable', 'High', 'deliverable phrases', true);
  scan(/\b(?:wbesite|webiste)\b/ig, 'deliverable', 'Likely spelling variation; confirm the intended deliverable.', 'deliverable', 'Medium', 'common typo', true);
  scan(/\b(?:my|our)\s+(?:[\w-]+\s+)?(?:business|shop|gym|clinic|restaurant|company|brand|salon|studio)\b/ig, 'business context');
  for (const [topic, pattern] of features) scan(new RegExp(pattern.source, 'ig'), topic, '', topic, 'High', 'feature list', true);
  scan(/\b(?:WordPress|Shopify|React|Next\.js|Vue|Angular|Laravel|Django|FastAPI|Rust|Stripe|WooCommerce)\b/ig, 'technology', '', 'technology', 'High', 'technology', true);

  scan(/\b\d[\d,]*(?:\.\d+)?\s?(?:k|lakh|lakhs)\s*(?:-|to)\s*\d[\d,]*(?:\.\d+)?\s?(?:k|lakh|lakhs)?\b/ig, 'budget', '', 'budget', 'High', 'price range', true);
  scan(/(?:₹|\bRs\.?|\bINR\b|\$|€|£)\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|lakh|lakhs))?(?:\s*(?:-|to)\s*(?:₹|Rs\.?|INR|\$|€|£)?\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|lakh|lakhs))?)?|\b\d[\d,]*(?:\.\d+)?\s?(?:k|lakh|lakhs)\s?(?:rs|INR)?/ig, 'budget', '', 'budget', 'High', 'price range', true);
  scan(/\b\d+\s+(?:pages?|screens?)\b/ig, 'page count', '', 'page count', 'High', 'page count', true);
  scan(/\b\d[\d,]*(?:\.\d+)?\s?(?:rs\.?|INR)\b/ig, 'budget', '', 'budget', 'High', 'price range', true);
  scan(/\b\d+\s*(?:-|to)\s*\d+\s*(?:days?|weeks?|months?)\b/ig, 'duration', 'Confirm the exact start date, end date and delivery milestones.', 'deadline', 'Medium', 'duration range', true);
  scan(/\b(?:next\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|end of (?:the )?month|this month|next month)\b/ig, 'deadline', 'Relative date needs a confirmed calendar date.', 'deadline', 'Medium', 'relative date', true);
  try {
    for (const date of chrono.parse(text, new Date(), { forwardDate: true })) {
      const start = date.index;
      const end = start + date.text.length;
      if (isNegated(text, start)) continue;
      const prefix = text.slice(Math.max(0, start - 12), start).match(/\b(?:by|before|until|on|within|in)\s*$/i);
      add('confirmed', prefix ? start - prefix[0].length : start, end, 'deadline', '', 'deadline', 'High', 'date parser');
    }
  } catch { /* Date parsing is best-effort; explicit evidence remains available. */ }

  const activeFeatureCount = features.filter(([, pattern]) =>
    out.some(item => item.status === 'confirmed' && pattern.test(item.quote ?? ''))
  ).length;

  for (const vaguePhrase of vague) {
    vaguePhrase.re.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = vaguePhrase.re.exec(text))) {
      let note = vaguePhrase.n;
      if (/\b(simple|basic|small)\b/i.test(match[0]) && activeFeatureCount >= 3)
        note = 'Request calls it simple but lists ' + activeFeatureCount + ' feature areas; reconcile scope.';
      const phrase = match[0].toLowerCase();
      const qkey = /\b(modern|clean|professional|beautiful)\b/.test(phrase) ? 'design' :
        /\b(simple|basic|small)\b/.test(phrase) ? 'scope' :
        /\b(user[- ]friendly|easy)\b/.test(phrase) ? 'usability' :
        /\b(asap|soon|quickly|urgent|fast)\b/.test(phrase) ? 'deadline' :
        /\b(budget negotiable|flexible budget|cheap|affordable)\b/.test(phrase) ? 'budget' :
        /\b(some|few|many|several)\b/.test(phrase) ? 'quantification' :
        /\b(like|similar to)\b/.test(phrase) ? 'reference' : 'etc';
      add('unclear', match.index, match.index + match[0].length, match[0], 'Open decision: ' + note, qkey, 'Medium', 'vague language');
    }
  }

  const has = (pattern: RegExp) => pattern.test(text);
  const missing = missingTopics.filter(([key]) => {
    if (key === 'commerce' && !has(/\b(shop|store|e-commerce|ecommerce|cart)\b/i)) return false;
    if (key === 'pages') return !has(/\b\d+\s+pages?\b|\b(?:home|about|services|product)\s+page\b/i) && !out.some(item => item.topic === 'page count');
    if (key === 'features') return activeFeatureCount === 0;
    if (key === 'content') return !out.some(item => item.qkey === 'content');
    if (key === 'deadline') return !has(/\b(?:ASAP|soon|quickly|urgent|fast|next\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|end of (?:the )?month)\b/i) && !out.some(item => item.qkey === 'deadline');
    if (key === 'budget') return !has(/\b(?:budget negotiable|flexible budget|cheap|affordable)\b/i) && !out.some(item => item.qkey === 'budget');
    return true;
  });
  for (const [key, topic, explanation, priority] of missing)
    out.push({ id: 'm' + (++seq), status: 'missing', topic, quote: null, start: null, end: null, note: 'Why it matters: ' + explanation, qkey: key, priority: priority as Item['priority'], source: 'missing-topic rules' });

  return validateItems(out.sort((a, b) => a.status === 'missing' ? 1 : b.status === 'missing' ? -1 : (a.start ?? 0) - (b.start ?? 0)), text);
}
