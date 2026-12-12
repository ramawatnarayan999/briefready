import { describe, it, expect } from 'vitest';
import { analyse } from './analyser';
import { validateItems } from './validate';
import { buildBrief, buildChecklist, buildQuestions } from './drafts';

const A = 'Need a modern e-commerce website for my clothing business. Budget negotiable. Delivery ASAP.';
const B = 'Build a modern website quickly.';
const C = 'hi, need a simple site for my gym with online booking, payments, member login and an admin panel. I’ll send the logo and photos. Need it before 20 December. Budget around 15000 rs.';
const fixtures = [A, B, C];

describe('analyser expected fixtures', () => {
  it('A: clothing e-commerce request labels', () => {
    const a = analyse(A);
    expect(a.some(i => i.quote === 'e-commerce website' && i.status === 'confirmed')).toBe(true);
    expect(a.some(i => i.quote === 'my clothing business' && i.status === 'confirmed')).toBe(true);
    expect(a.some(i => i.quote === 'modern' && i.status === 'unclear')).toBe(true);
    expect(a.some(i => i.quote === 'Budget negotiable' && i.status === 'unclear')).toBe(true);
    expect(a.some(i => i.quote === 'ASAP' && i.status === 'unclear')).toBe(true);
    expect(a.some(i => i.qkey === 'deadline' && i.status === 'missing')).toBe(false);
    expect(a.some(i => i.qkey === 'budget' && i.status === 'missing')).toBe(false);
    for (const k of ['pages', 'features', 'content', 'done', 'commerce', 'hosting'])
      expect(a.some(i => i.qkey === k && i.status === 'missing')).toBe(true);
  });
  it('B: one-line request labels only grounded phrases', () => {
    const a = analyse(B);
    expect(a.some(i => i.quote === 'website' && i.status === 'confirmed')).toBe(true);
    expect(a.some(i => i.quote === 'modern' && i.status === 'unclear')).toBe(true);
    expect(a.some(i => i.quote === 'quickly' && i.status === 'unclear')).toBe(true);
  });
  it('C: gym request coverage and content-owner tag', () => {
    const a = analyse(C);
    for (const q of ['site', 'my gym', 'online booking', 'payments', 'member login', 'admin panel'])
      expect(a.some(i => i.quote?.toLowerCase().includes(q) && i.status === 'confirmed')).toBe(true);
    expect(a.some(i => i.topic === 'content owner' && i.qkey === 'content')).toBe(true);
    expect(a.some(i => i.topic === 'deadline' && i.quote?.includes('20 December'))).toBe(true);
    expect(a.some(i => i.topic === 'budget' && i.quote?.includes('15000 rs'))).toBe(true);
    expect(a.some(i => i.status === 'unclear' && i.note.includes('feature areas'))).toBe(true);
    for (const k of ['content', 'deadline', 'budget'])
      expect(a.some(i => i.qkey === k && i.status === 'missing')).toBe(false);
  });
});

describe('robustness cases', () => {
  it.each([
    ['empty', ''], ['whitespace', '   '], ['6000 characters', 'a'.repeat(6000)],
    ['non-English', 'नमस्ते दुनिया'], ['emoji', '😀 🚀'], ['ALL CAPS', 'WE NEED A WEBSITE ASAP'],
    ['price only', '$1200'], ['date only', '20 December'],
    ['email with signature', 'Hi team, please build a website. Regards, John\nSent from my phone'],
    ['contradictory request', 'Make it cheap but premium and simple with every feature'],
  ])('%s preserves evidence invariants', (_label, text) => {
    const a = analyse(text);
    for (const i of a) {
      if (i.status === 'missing') expect(i.quote).toBeNull();
      else {
        expect(i.quote).not.toBeNull();
        expect(text.slice(i.start ?? 0, i.end ?? 0)).toBe(i.quote);
      }
    }
  });
});

describe('evidence and drafts invariants', () => {
  it.each(fixtures)('brief and checklist only carry confirmed scope for %s', text => {
    const a = validateItems(analyse(text), text);
    const brief = buildBrief(a);
    const confirmedSection = brief.split('Open items')[0];
    const confirmed = a.filter(i => i.status === 'confirmed');
    const unresolved = a.filter(i => i.status !== 'confirmed');
    for (const i of confirmed) expect(confirmedSection).toContain('“' + i.quote + '”');
    for (const i of unresolved) if (i.quote) expect(confirmedSection).not.toContain(i.quote);
    expect(buildChecklist(a).confirmed).toEqual(confirmed.map(i => i.quote || i.topic));
    expect(buildChecklist(a).pending.length).toBe(unresolved.length);
    expect(brief).toContain('Draft for review. Not a contract or quote.');
  });
  it('drops forged confirmed and unclear evidence', () => {
    const bad = [
      { id: 'x', status: 'confirmed', topic: 'x', quote: 'fake', start: 0, end: 4, note: '', qkey: 'x', priority: 'High' },
      { id: 'y', status: 'unclear', topic: 'y', quote: 'wrong', start: 0, end: 5, note: '', qkey: 'y', priority: 'Medium' },
    ] as any;
    expect(validateItems(bad, 'real')).toEqual([]);
  });
  it('questions deduplicate by semantic topic and rank priorities, max 8', () => {
    const qs = buildQuestions(analyse(A));
    expect(qs.length).toBeLessThanOrEqual(8);
    expect(new Set(qs.map(q => q.topic)).size).toBe(qs.length);
    expect(qs[0].priority).toBe('High');
    expect(qs.some(q => q.topic === 'design')).toBe(true);
    expect(qs.filter(q => q.topic === 'design')).toHaveLength(1);
  });
});

describe('responsibility ownership', () => {
  it('recognises developer-assigned content and does not ask who owns it', () => {
    const text = 'Build a website; you will write the copy and provide photos.';
    const a = analyse(text);
    expect(a.some(i => i.topic === 'content owner' && i.quote && text.slice(i.start ?? 0, i.end ?? 0) === i.quote)).toBe(true);
    expect(a.some(i => i.qkey === 'content' && i.status === 'missing')).toBe(false);
  });

  it('still marks content owner missing when responsibility is unrelated to content', () => {
    const a = analyse("Build a website. I'll handle hosting.");
    expect(a.some(i => i.qkey === 'content' && i.status === 'missing')).toBe(true);
  });

  it('does not confirm negated features or truncate on "Best practices"', () => {
    const neg = analyse('Build a website, no payments and not WordPress.');
    expect(neg.some(i => i.status === 'confirmed' && (i.topic === 'payments' || i.topic === 'technology'))).toBe(false);

    const bestPractices = analyse('Build a website.\nBest practices for SEO and search.');
    expect(bestPractices.some(i => i.quote === 'SEO' && i.status === 'confirmed')).toBe(true);
  });

  it('does not turn default user-added note into a literal client question', () => {
    const qs = buildQuestions([
      {
        id: 'user-1',
        status: 'unclear',
        topic: 'custom scope',
        quote: 'custom scope',
        start: 0,
        end: 12,
        note: 'Added by you',
        qkey: 'user-added',
        priority: 'Medium',
        source: 'you',
        addedByUser: true,
      },
    ]);
    expect(qs).toHaveLength(1);
    expect(qs[0].question).not.toBe('Added by you');
    expect(qs[0].question).toContain('custom scope');
  });
});
