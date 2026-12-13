import { Component, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { ErrorInfo, ReactNode, RefObject } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { Toaster, toast } from 'sonner';
import { Copy, FileText } from 'lucide-react';
import { analyseRequest } from './lib/api';
import { analyse } from './lib/analyser';
import { emptyStateExample } from './lib/example';
import { buildBrief, buildChecklist, buildQuestions } from './lib/drafts';
import { normalizeRequest } from './lib/normalize';
import { getPrivacyNotice } from './lib/privacy';
import { validateItems } from './lib/validate';
import type { Item } from './lib/schema';
import './App.css';
import Header from './components/Header';
import Summary from './components/Summary';

type State = {
  text: string;
  items: Item[];
  analyzedText: string;
  reject: string[];
  done: boolean;
  tab: string;
  brief: string;
  briefEdited: boolean;
  checked: string[];
  error: string;
  notice: string;
  active: string;
  clipped: boolean;
  edited: string[];
  runId: number;
  engine: string;
};

type Action =
  | { type: 'text'; value: string; clipped: boolean }
  | { type: 'run'; items: Item[]; notice: string; engine: string; text: string }
  | { type: 'removeAi' }
  | { type: 'reject'; id: string }
  | { type: 'restore'; id: string }
  | { type: 'note'; id: string; value: string }
  | { type: 'brief'; value: string }
  | { type: 'syncBrief'; items: Item[] }
  | { type: 'tab'; value: string }
  | { type: 'check'; value: string[] }
  | { type: 'active'; id: string }
  | { type: 'error'; value: string }
  | { type: 'add'; item: Item }
  | { type: 'clear' };

const initial: State = {
  text: '',
  items: [],
  analyzedText: '',
  reject: [],
  done: false,
  tab: 'brief',
  brief: '',
  briefEdited: false,
  checked: [],
  error: '',
  notice: '',
  active: '',
  clipped: false,
  edited: [],
  runId: 0,
  engine: 'rules-v1',
};

function rebuildBriefIfUnedited(state: State, items: Item[], reject: string[]): string {
  if (state.briefEdited) return state.brief;
  const active = items.filter(item => !reject.includes(item.id));
  return buildBrief(validateItems(active, state.analyzedText));
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'text':
      return { ...state, text: action.value, clipped: action.clipped, error: '' };
    case 'run': {
      const valid = validateItems(action.items, action.text);
      return {
        ...state,
        items: action.items,
        analyzedText: action.text,
        reject: [],
        checked: [],
        edited: [],
        done: true,
        brief: buildBrief(valid),
        briefEdited: false,
        notice: action.notice || '',
        error: '',
        active: '',
        runId: state.runId + 1,
        engine: action.engine,
      };
    }
    case 'removeAi': {
      const items = state.items.filter(item => item.source !== 'ai');
      const reject = state.reject.filter(id => items.some(item => item.id === id));
      return { ...state, items, reject, brief: buildBrief(validateItems(items.filter(item => !reject.includes(item.id)), state.analyzedText)), briefEdited: false };
    }
    case 'reject': {
      const reject = [...state.reject, action.id];
      return { ...state, reject, brief: rebuildBriefIfUnedited(state, state.items, reject) };
    }
    case 'restore': {
      const reject = state.reject.filter(id => id !== action.id);
      return { ...state, reject, brief: rebuildBriefIfUnedited(state, state.items, reject) };
    }
    case 'note':
      return {
        ...state,
        items: state.items.map(item => item.id === action.id ? { ...item, note: action.value, editedByUser: true } : item),
        edited: [...new Set([...state.edited, action.id])],
      };
    case 'brief':
      return { ...state, brief: action.value, briefEdited: true };
    case 'syncBrief':
      return { ...state, brief: buildBrief(action.items), briefEdited: false };
    case 'tab':
      return { ...state, tab: action.value };
    case 'check':
      return { ...state, checked: action.value };
    case 'active':
      return { ...state, active: action.id };
    case 'error':
      return { ...state, error: action.value };
    case 'add': {
      const items = [...state.items, action.item];
      return { ...state, items, brief: rebuildBriefIfUnedited(state, items, state.reject) };
    }
    case 'clear':
      return initial;
    default:
      return state;
  }
}

const samples = [
  'Need a modern e-commerce website for my clothing business. Budget negotiable. Delivery ASAP.',
  'Build a modern website quickly.',
  'hi, need a simple site for my gym with online booking, payments, member login and an admin panel. I’ll send the logo and photos. Need it before 20 December. Budget around 15000 rs',
];
const manualTopics = ['Pages and sections', 'Features', 'Content owner', 'Deadline', 'Budget', 'Definition of done', 'Hosting and domain', 'Revisions and support'];

class ErrorBoundary extends Component<{ request: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('BriefReady render failure', error, info); }
  render() {
    if (this.state.failed) {
      return (
        <main className="failure">
          <h1>Analysis failed. Your text is unchanged.</h1>
          <label htmlFor="preserved-request">Original request</label>
          <textarea id="preserved-request" readOnly value={this.props.request} />
          <ManualChecklist />
        </main>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, initial);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');
  const [aiOn, setAiOn] = useState(false);
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [draftsVisible, setDraftsVisible] = useState(false);
  const [draftsSafe, setDraftsSafe] = useState(false);
  const [fieldFocused, setFieldFocused] = useState(false);
  const aiSwitchRef = useRef<HTMLButtonElement>(null);
  const aiPanelRef = useRef<HTMLDivElement>(null);
  const apiUrl = import.meta.env.VITE_API_URL || '';
  const apiConfigured = Boolean(apiUrl);
  const [apiHealth, setApiHealth] = useState<{ provider: string; llm_configured: boolean; ai_available: boolean; ai_notice: string; zdr_confirmed: boolean; model?: string } | null>(null);
  const exampleText = emptyStateExample;
  const exampleItems = useMemo(() => analyse(exampleText), []);
  useEffect(() => {
    if (!apiConfigured) { setApiHealth(null); return; }
    const controller = new AbortController();
    fetch(apiUrl.replace(/\/$/, '') + '/health', { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error('Health unavailable'); return response.json(); })
      .then(data => setApiHealth({ provider: String(data.provider || 'server'), llm_configured: Boolean(data.llm_configured), ai_available: Boolean(data.ai_available), ai_notice: String(data.ai_notice || ''), zdr_confirmed: Boolean(data.zdr_confirmed), model: String(data.model || '') }))
      .catch(() => setApiHealth(null));
    return () => controller.abort();
  }, [apiConfigured, apiUrl]);
  const privacyNotice = getPrivacyNotice(apiConfigured, apiHealth, aiOn);
  const privacyDetail = !apiConfigured
    ? 'Local mode keeps your request in this browser and makes no network requests.'
    : apiHealth?.ai_available && aiOn
      ? 'AI help is on for this request. Review the external-provider notice before enabling it.'
      : 'Server mode sends request text to the BriefReady API for rules-based analysis; it is not sent automatically to your client.';
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try { return localStorage.getItem('briefready-theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0D1114' : '#F3F5F4');
    try { localStorage.setItem('briefready-theme', theme); } catch { /* Storage may be disabled. */ }
  }, [theme]);

  const current = state.text === state.analyzedText;
  const activeItems = state.items.filter(item => !state.reject.includes(item.id));
  const validItems = validateItems(activeItems, state.analyzedText);
  const validIds = new Set(validItems.map(item => item.id));
  const invalidItems = activeItems.filter(item => !validIds.has(item.id));
  const shownItems = [
    ...validItems,
    ...invalidItems.map(item => ({ ...item, status: 'missing' as const, quote: null, start: null, end: null, note: 'Quote not found' })),
  ];
  const counts = {
    confirmed: validItems.filter(item => item.status === 'confirmed').length,
    unclear: validItems.filter(item => item.status === 'unclear').length,
    missing: validItems.filter(item => item.status === 'missing').length,
  };
  const focus = (id: string) => {
    dispatch({ type: 'active', id });
    document.getElementById('note-' + id)?.scrollIntoView?.({ block: 'nearest', behavior: 'auto' });
  };

  async function run() {
    if (busy) return;
    if (!state.text.trim()) {
      dispatch({ type: 'error', value: 'Paste a client request first' });
      inputRef.current?.setAttribute('aria-invalid', 'true');
      inputRef.current?.focus();
      return;
    }
    inputRef.current?.removeAttribute('aria-invalid');
    setBusy(true);
    try {
      performance.clearMarks('briefready-analysis-start');
      performance.clearMarks('briefready-analysis-end');
      performance.clearMeasures('briefready-analysis');
      performance.mark('briefready-analysis-start');
      const normalized = normalizeRequest(state.text);
      if (normalized.text !== state.text) dispatch({ type: 'text', value: normalized.text, clipped: normalized.clipped });
      const result = await analyseRequest(normalized.text, aiOn, aiOn);
      performance.mark('briefready-analysis-end');
      performance.measure('briefready-analysis', 'briefready-analysis-start', 'briefready-analysis-end');
      dispatch({ type: 'run', items: result.items, notice: result.notice, engine: result.engine, text: normalized.text });
      window.setTimeout(() => {
        const heading = document.getElementById('review-heading');
        document.getElementById('review')?.scrollIntoView?.({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        heading?.focus({ preventScroll: true });
      }, 50);
    } catch {
      dispatch({ type: 'error', value: 'Analysis failed. Your text is unchanged.' });
    } finally {
      setBusy(false);
    }
  }

  function copy(value: string, key = 'copy') {
    const success = () => {
      setCopied(key);
      toast.success('Copied');
      window.setTimeout(() => setCopied(current => current === key ? '' : current), 1600);
    };
    const fallback = () => {
      const element = document.createElement('textarea');
      element.value = value;
      document.body.append(element);
      element.select();
      document.execCommand('copy');
      element.remove();
      success();
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(value).then(success).catch(fallback);
    else fallback();
  }

  useEffect(() => {
    if (!showAiPanel) return;
    const onEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); setShowAiPanel(false); window.setTimeout(() => aiSwitchRef.current?.focus(), 0); } };
    document.addEventListener('keydown', onEscape);
    return () => document.removeEventListener('keydown', onEscape);
  }, [showAiPanel]);

  useEffect(() => {
    const updateFocus = (event: FocusEvent) => setFieldFocused(Boolean((event.target as HTMLElement | null)?.matches?.('textarea,input,[contenteditable="true"]')));
    const clearFocus = () => setFieldFocused(Boolean(document.activeElement?.matches?.('textarea,input,[contenteditable="true"]')));
    document.addEventListener('focusin', updateFocus);
    document.addEventListener('focusout', clearFocus);
    return () => { document.removeEventListener('focusin', updateFocus); document.removeEventListener('focusout', clearFocus); };
  }, []);

  useEffect(() => {
    if (!draftsVisible) { setDraftsSafe(true); return; }
    const checkOverlap = () => {
      const floating = document.querySelector('.floating-drafts');
      if (!floating) return;
      const a = floating.getBoundingClientRect();
      const collision = Array.from(document.querySelectorAll('.submitrow .primary, .ai-control, .localnote, .note, .sample, .ai-results-line, .live-evidence')).some(node => {
        const b = node.getBoundingClientRect();
        return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < window.innerHeight && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      });
      floating.classList.toggle('collision-hidden', collision);
      setDraftsSafe(!collision);
    };
    checkOverlap();
    window.addEventListener('scroll', checkOverlap, { passive: true });
    window.addEventListener('resize', checkOverlap);
    return () => { window.removeEventListener('scroll', checkOverlap); window.removeEventListener('resize', checkOverlap); };
  }, [draftsVisible, fieldFocused, state.runId, state.items.length]);

  useEffect(() => {
    const target = document.getElementById('drafts');
    if (!target || !state.done || !current || typeof IntersectionObserver === 'undefined') { setDraftsVisible(false); return; }
    const observer = new IntersectionObserver(entries => setDraftsVisible(!(entries[0]?.isIntersecting && entries[0].intersectionRatio >= 0.15)), { threshold: [0, 0.15] });
    observer.observe(target);
    return () => observer.disconnect();
  }, [state.done, current, state.runId]);

  return (
    <ErrorBoundary request={state.text}>
      <a className="skip" href="#main-content" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus({ preventScroll: true }); }}>Skip to main content</a>
      <Header theme={theme} onToggle={() => setTheme(value => value === 'dark' ? 'light' : 'dark')} />
      <main id="main-content" tabIndex={-1}>
        <section className="hero">
          <div className="hero-copy">
            <h1>What did the client actually ask for?</h1>
            <p className="lead">Paste a project request. See what is confirmed, what is unclear and what is missing.</p>
          </div>
        </section>

        <RequestInput state={state} dispatch={dispatch} inputRef={inputRef} busy={busy} run={run} privacyNotice={privacyNotice} exampleText={exampleText} exampleItems={exampleItems} aiOn={aiOn} setAiOn={setAiOn} apiHealth={apiHealth} showAiPanel={showAiPanel} setShowAiPanel={setShowAiPanel} aiSwitchRef={aiSwitchRef} aiPanelRef={aiPanelRef} setFieldFocused={setFieldFocused} />

        {state.done && !current && (
          <p className="stale" role="status">Out of date. Your request changed after analysis. Analyse it again to refresh the evidence and drafts.</p>
        )}
        {state.error && (
          <section className="failure" role="alert">
            <h2>Analysis failed. Your text is unchanged.</h2>
            <p>Your original request is still here. Use this manual checklist while the analyser is unavailable.</p>
            <ManualChecklist />
          </section>
        )}
        {state.done && current && (
          <>
            <section id="review" className="results fadein">
              <div className="reviewtitle">
                <div>
                  <h2 id="review-heading" tabIndex={-1}>Review the evidence</h2>
                  <p>Confirmed and unclear findings must match the client’s exact words.</p>
                </div>
                <div>
                  <Summary counts={counts} />
                  <span className="engine-badge">{state.engine === 'groq' ? 'Analysed with AI help' : 'Analysed with rules only'}</span>
                  <p className="evidence-status" role="status">
                    {invalidItems.length
                      ? invalidItems.length + ' quotes not found. Items marked “Quote not found” are excluded from drafts.'
                      : 'All ' + validItems.filter(item => item.status !== 'missing').length + ' quotes found in the original text.'}
                  </p>
                </div>
              </div>
              {state.items.some(item => item.source === 'ai') && <div className="ai-results-line"><span>These results include AI suggestions.</span><button className="copybtn" onClick={() => { dispatch({ type: 'removeAi' }); window.setTimeout(() => document.querySelector<HTMLElement>('.summary')?.focus({ preventScroll: true }), 0); }}>Remove AI suggestions</button></div>}
              {state.notice && <p className="notice" role="status">{state.notice}</p>}
              {warningText(state.text, state.clipped) && <p className="warning" role="status">{warningText(state.text, state.clipped)}</p>}
              {!validItems.some(item => item.status !== 'missing') && (
                <p className="emptyresult">Nothing recognisable found. Add what is needed, by when and for whom.</p>
              )}
              <div className="reviewgrid">
                <DocumentPane
                  text={state.analyzedText}
                  items={validItems}
                  active={state.active}
                  focus={focus}
                  onAdd={item => dispatch({ type: 'add', item })}
                />
                <NotesPane
                  runId={state.runId}
                  items={shownItems}
                  all={state.items}
                  rejected={state.reject}
                  active={state.active}
                  focus={focus}
                  save={(id, value) => dispatch({ type: 'note', id, value })}
                  reject={id => dispatch({ type: 'reject', id })}
                  restore={id => dispatch({ type: 'restore', id })}
                  edited={state.edited}
                />
              </div>
            </section>
            <DraftTabs
              state={invalidItems.length && !state.briefEdited ? { ...state, brief: buildBrief(validItems) } : state}
              dispatch={dispatch}
              copy={copy}
              copied={copied}
              items={validItems}
            />
          </>
        )}

        <section className="bottominfo">
          <div id="how">
            <h2>How this works</h2>
            <p>Evidence first: review every finding before sharing. Confirmed and unclear findings quote the client’s exact words; missing topics never invent quotes.</p>
          </div>
          <div id="privacy">
            <h2>Your data</h2>
            <p>
              {privacyDetail}
            </p>
          </div>
        </section>
      </main>
      {state.done && current && <button className={'floating-drafts' + (draftsVisible ? ' visible' : '') + (fieldFocused ? ' field-focused' : '') + (!draftsSafe ? ' collision-hidden' : '')} aria-label="Go to drafts" onClick={() => { setDraftsVisible(false); const target=document.getElementById('drafts'); target?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}); window.setTimeout(() => document.querySelector<HTMLElement>('#drafts [role=tab][aria-selected="true"]')?.focus({preventScroll:true}), 0); }}><FileText aria-hidden="true"/><span>Drafts</span></button>}
      <Toaster position="bottom-center" />
    </ErrorBoundary>
  );
}

function warningText(text: string, clipped: boolean) {
  const words = text.toLowerCase().match(/[a-z]{2,}/g) || [];
  const common = words.filter(word => ['the', 'and', 'for', 'with', 'need', 'want', 'website', 'build', 'make', 'please', 'from', 'that', 'this', 'you', 'your', 'client', 'project'].includes(word)).length;
  const warnings = [];
  if (text.trim().length < 20) warnings.push('This request is very short; add more context before relying on the review.');
  const nonLatin = /[^\u0000-\u024F\d\s]/u.test(text);
  if ((words.length >= 5 && common / words.length < 0.12) || (nonLatin && words.length < 5)) warnings.push('This text may not be English; the local analyser works best with English. Review every result manually.');
  if (clipped) warnings.push('The request was clipped at 6,000 characters; analyse the missing remainder separately.');
  return warnings.join(' ');
}

function ManualChecklist() {
  return (
    <ul className="manual-checklist">
      {manualTopics.map(topic => <li key={topic}><label><input type="checkbox" /> {topic}</label></li>)}
    </ul>
  );
}

function RequestInput({
  state, dispatch, inputRef, busy, run, privacyNotice, exampleText, exampleItems, aiOn, setAiOn, apiHealth, showAiPanel, setShowAiPanel, aiSwitchRef, aiPanelRef, setFieldFocused,
}: {
  state: State;
  dispatch: (action: Action) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  busy: boolean;
  run: () => void;
  privacyNotice: string;
  exampleText: string;
  exampleItems: Item[];
  aiOn: boolean; setAiOn: (value: boolean) => void;
  apiHealth: { provider: string; ai_available: boolean; ai_notice: string } | null;
  showAiPanel: boolean; setShowAiPanel: (value: boolean) => void;
  aiSwitchRef: RefObject<HTMLButtonElement | null>; aiPanelRef: RefObject<HTMLDivElement | null>;
  setFieldFocused: (value: boolean) => void;
}) {
  return (
    <section className="inputsheet">
      <div className="request-heading">
        <div>
          <label id="request-label-title" className="request-title" htmlFor="request">Client request</label>
          <p>Paste the message as you received it. Keep the client’s words.</p>
        </div>
        <span className={'request-count ' + (state.text.length > 5700 ? 'near-limit' : '')}>{state.text.length.toLocaleString()} / 6,000</span>
      </div>
      <div className="paperinput">
        <textarea
          id="request"
          ref={inputRef}
          onFocus={() => setFieldFocused(true)} onBlur={() => setFieldFocused(false)}
          value={state.text}
          onChange={event => {
            const result = normalizeRequest(event.target.value);
            dispatch({ type: 'text', value: result.text, clipped: result.clipped });
          }}
          onKeyDown={event => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
              event.preventDefault();
              void run();
            }
          }}
          placeholder="Paste an email, chat message or project brief"
          aria-describedby={state.error === 'Paste a client request first' ? 'request-error' : undefined}
          aria-invalid={state.error === 'Paste a client request first' ? true : undefined}
        />
        {state.error === 'Paste a client request first' && <p id="request-error" className="field-error" role="status">Paste a client request first</p>}
      </div>
      <div className="samplebar">
        <span>Try an example</span>
        {samples.map((sample, index) => (
          <button className="sample" key={index} onClick={() => {
            dispatch({ type: 'text', value: sample, clipped: false });
            inputRef.current?.focus();
          }}>{['Clothing shop', 'One-line request', 'Gym booking'][index]}</button>
        ))}
        <span className="keyhint">Ctrl or ⌘ plus Enter</span>
      </div>
      <div className="ai-control">
        <label htmlFor="ai-help-switch">AI help</label>
        <button ref={aiSwitchRef} id="ai-help-switch" type="button" role="switch" aria-checked={aiOn} disabled={!apiHealth?.ai_available} className="ai-switch" onClick={() => {
          if (aiOn) { setAiOn(false); return; }
          setShowAiPanel(true);
          window.setTimeout(() => aiPanelRef.current?.querySelector<HTMLInputElement>('input[type=checkbox]')?.focus(), 0);
        }}><span /></button>
        <span className="ai-state">{aiOn ? 'On' : 'Off'}</span>
        {!apiHealth?.ai_available && <span className="ai-helptext">AI help is not available right now</span>}
        {aiOn && <button className="ai-privacy-link" onClick={() => { setShowAiPanel(true); window.setTimeout(() => aiPanelRef.current?.focus(), 0); }}>What is sent?</button>}
      </div>
      {showAiPanel && (
        <div className="ai-consent" ref={aiPanelRef} tabIndex={-1} aria-label="AI help privacy notice">
          <p>{apiHealth?.ai_notice || 'AI help is not available right now.'}</p>
          {!aiOn && <label><input type="checkbox" /> I understand, and I want AI help for this request</label>}
          <div className="ai-consent-actions">
            {aiOn
              ? <button className="btn quiet" onClick={() => { setAiOn(false); setShowAiPanel(false); window.setTimeout(() => aiSwitchRef.current?.focus(), 0); }}>Turn off AI help</button>
              : <button className="btn primary" onClick={() => {
                  const checked = aiPanelRef.current?.querySelector<HTMLInputElement>('input[type=checkbox]')?.checked;
                  if (!checked) { toast.error('Please confirm before turning on AI help.'); return; }
                  setAiOn(true); setShowAiPanel(false); window.setTimeout(() => aiSwitchRef.current?.focus(), 0);
                }}>Turn on AI help</button>}
            <button className="btn quiet" onClick={() => { setShowAiPanel(false); window.setTimeout(() => aiSwitchRef.current?.focus(), 0); }}>Cancel</button>
          </div>
        </div>
      )}
      <div className="submitrow">
        <button className="btn primary" disabled={busy} onClick={() => void run()}>
          {busy ? 'Analysing…' : state.done ? 'Analyse again' : 'Analyse request'}
        </button>
        <button className="btn quiet" onClick={() => { dispatch({ type: 'clear' }); inputRef.current?.removeAttribute('aria-invalid'); inputRef.current?.focus(); }}>Clear</button>
        <span className="localnote" role="status">{privacyNotice}</span>
      </div>
      {!state.done && (
        <div className="empty-sample" aria-label="Example generated by the BriefReady analyser" data-testid="analyser-example" data-example-text={exampleText}>
          <p>{render(exampleText, exampleItems, '', () => {})}</p>
          <div>
            {exampleItems.map(item => (
              <article className={'note ' + item.status} key={item.id} data-testid="example-item" data-status={item.status} data-quote={item.quote || ''} data-topic={item.topic}>
                <div className="notetop"><strong>{item.status[0].toUpperCase() + item.status.slice(1)}</strong><span>{item.topic}</span></div>
                {item.quote && <blockquote>“{item.quote}”</blockquote>}
                <p>{item.note}</p>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function getTextOffset(root: Element, container: Node, nodeOffset: number): number {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: node => node.parentElement?.closest('sup') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  let offset = 0;
  let current: Node | null;
  while ((current = walker.nextNode())) {
    if (current === container) return offset + nodeOffset;
    offset += current.textContent?.length ?? 0;
  }
  return -1;
}

function DocumentPane({
  text, items, active, focus, onAdd,
}: {
  text: string;
  items: Item[];
  active: string;
  focus: (id: string) => void;
  onAdd: (item: Item) => void;
}) {
  const [selection, setSelection] = useState<{ quote: string; start: number; end: number } | null>(null);
  const activeItem = items.find(item => item.id === active);

  function capture() {
    const activeSelection = window.getSelection();
    const range = activeSelection?.rangeCount ? activeSelection.getRangeAt(0) : null;
    const root = document.querySelector('.sourcecontent');
    if (!range || !root || !root.contains(range.startContainer) || !root.contains(range.endContainer)) {
      setSelection(null);
      return;
    }
    const start = getTextOffset(root, range.startContainer, range.startOffset);
    const end = getTextOffset(root, range.endContainer, range.endOffset);
    if (start < 0 || end <= start || end > text.length) {
      setSelection(null);
      return;
    }
    const quote = text.slice(start, end);
    if (!quote.trim()) {
      setSelection(null);
      return;
    }
    setSelection({ quote, start, end });
  }

  function add(status: 'confirmed' | 'unclear') {
    if (!selection || text.slice(selection.start, selection.end) !== selection.quote) return;
    onAdd({
      id: 'user-' + Date.now(),
      status,
      topic: selection.quote.slice(0, 48),
      quote: selection.quote,
      start: selection.start,
      end: selection.end,
      note: 'Added by you',
      qkey: 'user-added',
      priority: 'Medium',
      source: 'you',
      addedByUser: true,
    });
    setSelection(null);
    window.getSelection()?.removeAllRanges();
  }

  return (
    <section className="sourcepane">
      <p className="live-evidence" aria-live="polite">{activeItem?.quote ? `Evidence selected: “${activeItem.quote}”` : 'Select a highlighted phrase to inspect its linked finding.'}</p>
      <details className="originaldetails" open>
        <summary className="panehead">Original project message <span>Exact client wording</span></summary>
        <div className="sourcecontent" role="region" aria-label="Original request" tabIndex={0} onMouseUp={capture} onKeyUp={capture}>{render(text, items, active, focus)}</div>
        <div className="legend">
          <span><i className="confirmed" />Confirmed</span>
          <span><i className="unclear" />Unclear</span>
          <span><i className="missing" />Missing — no quote</span>
        </div>
      </details>
      {selection && (
        <div className="selection-tools" role="group" aria-label="Add selected text">
          <span>Selected: “{selection.quote}”</span>
          <button onClick={() => add('confirmed')}>Add as Confirmed</button>
          <button onClick={() => add('unclear')}>Add as Unclear</button>
        </div>
      )}
    </section>
  );
}

function render(text: string, items: Item[], active: string, focus: (id: string) => void) {
  let cursor = 0, number = 0;
  const spans = items
    .filter(item => item.quote && item.start !== null && item.end !== null && text.slice(item.start, item.end) === item.quote)
    .sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
  const output: ReactNode[] = [];
  for (const item of spans) {
    const start = item.start!, end = item.end!;
    if (start < cursor) continue;
    output.push(text.slice(cursor, start));
    output.push(
      <mark
        id={'q-' + item.id}
        key={item.id}
        className={item.status + ' ' + (active === item.id ? 'active' : '')}
        tabIndex={-1}
        aria-label={item.status + ' evidence ' + item.topic}
        onMouseEnter={() => focus(item.id)}
        onFocus={() => focus(item.id)}
        onClick={() => {
          focus(item.id);
          document.getElementById('note-' + item.id)?.focus();
        }}
      >
        {item.quote}
        <sup>{++number}</sup>
      </mark>
    );
    cursor = end;
  }
  output.push(text.slice(cursor));
  return output;
}

function NotesPane({
  runId, items, all, rejected, active, focus, save, reject, restore, edited,
}: {
  runId: number;
  items: Item[];
  all: Item[];
  rejected: string[];
  active: string;
  focus: (id: string) => void;
  save: (id: string, value: string) => void;
  reject: (id: string) => void;
  restore: (id: string) => void;
  edited: string[];
}) {
  const counts = {
    confirmed: items.filter(item => item.status === 'confirmed' && item.note !== 'Quote not found').length,
    unclear: items.filter(item => item.status === 'unclear').length,
    missing: items.filter(item => item.status === 'missing' && item.note !== 'Quote not found').length,
  };
  return (
    <section className="notespane">
      <div className="panehead">Findings <span>{items.length} items</span></div>
      {(['confirmed', 'unclear', 'missing'] as const).map(status => (
        <div className={'group ' + status} key={status}>
          <div className="grouphead">
            <i className="statusdot" />
            <h3>{status[0].toUpperCase() + status.slice(1)}</h3>
            <span className="groupcount">{counts[status]}</span>
          </div>
          {items.filter(item => item.status === status).map(item => (
            <Note
              key={`${runId}-${item.id}`}
              item={item}
              active={active === item.id}
              focus={focus}
              save={value => save(item.id, value)}
              reject={() => reject(item.id)}
              edited={edited.includes(item.id) || !!item.editedByUser}
            />
          ))}
        </div>
      ))}
      {rejected.length > 0 && (
        <div className="restore">
          Rejected: {rejected.map(id => <button key={id} onClick={() => restore(id)}>Restore {all.find(item => item.id === id)?.topic}</button>)}
        </div>
      )}
    </section>
  );
}

function Note({
  item, active, focus, save, reject, edited,
}: {
  item: Item;
  active: boolean;
  focus: (id: string) => void;
  save: (value: string) => void;
  reject: () => void;
  edited: boolean;
}) {
  const [value, setValue] = useState(item.note);
  const editRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    setValue(item.note);
    if (editRef.current && document.activeElement !== editRef.current) {
      editRef.current.textContent = item.note || 'Add note';
    }
  }, [item.id, item.note]);

  return (
    <article
      id={'note-' + item.id}
      tabIndex={-1}
      className={'note ' + (active ? 'focused' : '')}
      onMouseEnter={() => focus(item.id)}
      onFocus={() => focus(item.id)}
    >
      <div className="notetop">
        <strong>{item.topic}</strong>
        <span className="priority">{item.priority}</span>
      </div>
      {item.quote && <blockquote>{item.quote}</blockquote>}
      {item.note === 'Quote not found' ? (
        <p className="quote-invalid">Quote not found</p>
      ) : (
        <p
          ref={editRef}
          className="editable"
          role="textbox"
          contentEditable
          suppressContentEditableWarning
          onFocus={() => {
            if (editRef.current && !value && editRef.current.textContent === 'Add note') {
              editRef.current.textContent = '';
            }
          }}
          onBlur={() => {
            if (editRef.current && !editRef.current.textContent?.trim()) {
              editRef.current.textContent = 'Add note';
            }
          }}
          onInput={event => setValue(event.currentTarget.textContent || '')}
          onKeyDown={event => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); save(value); toast.success('Note saved'); }
            if (event.key === 'Escape') { event.preventDefault(); setValue(item.note); if (editRef.current) editRef.current.textContent = item.note || 'Add note'; }
          }}
          aria-label={'Editable note ' + item.topic}
          aria-multiline="true"
        />
      )}
      <div className="provenance">
        {item.addedByUser ? 'You added this' : 'Found by: ' + (item.source === 'ai' ? 'AI help' : item.source || 'local rules')}
        {edited && <span> Edited by you</span>}
      </div>
      <div className="notebottom">
        {item.note !== 'Quote not found' && (
          <button onClick={() => { save(value); toast.success('Note saved'); }}>Save note</button>
        )}
        {item.quote && (
          <button
            aria-label={'Locate quote ' + item.topic}
            onClick={() => { const quote = document.getElementById('q-' + item.id); quote?.scrollIntoView?.({ block: 'center', behavior: 'auto' }); quote?.focus({ preventScroll: true }); }}
          >
            Locate quote
          </button>
        )}
        <button onClick={reject}>Reject finding</button>
      </div>
    </article>
  );
}

function EditableSpan({ initialText, onCommit }: { initialText: string; onCommit: (text: string) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (ref.current && document.activeElement !== ref.current) {
      ref.current.textContent = initialText;
    }
  }, [initialText]);
  return (
    <span
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      onInput={event => onCommit(event.currentTarget.textContent || '')}
    />
  );
}

function DraftTabs({
  state, dispatch, copy, copied, items,
}: {
  state: State;
  dispatch: (action: Action) => void;
  copy: (text: string, key?: string) => void;
  copied: string;
  items: Item[];
}) {
  const checklist = buildChecklist(items);
  const questions = buildQuestions(items);
  const [editedChecklist, setEditedChecklist] = useState<Record<string, string>>({});
  const [editedQuestions, setEditedQuestions] = useState<Record<string, string>>({});
  const [messageMode, setMessageMode] = useState(false);
  const [opening, setOpening] = useState('Hi, thanks for sharing the project details. I have reviewed your request and would like to clarify a few points:');
  const [closing, setClosing] = useState('Thank you. I look forward to your answers.');

  useEffect(() => {
    setEditedChecklist({});
    setEditedQuestions({});
  }, [state.runId]);

  const checklistKey = (item: string, index: number) => `${state.runId}-${index}-${item}`;
  const allMarkdown = [
    '# BriefReady review',
    '',
    '## Project brief',
    state.brief,
    '',
    '## Checklist',
    '### Confirmed',
    ...checklist.confirmed.map((item, index) => '- [' + (state.checked.includes(item) ? 'x' : ' ') + '] ' + (editedChecklist[checklistKey(item, index)] ?? item)),
    '### Still to confirm',
    ...checklist.pending.map(item => '- [ ] ' + item),
    '## Client questions',
    ...questions.map((item, index) => (index + 1) + '. [' + item.priority + '] ' + (editedQuestions[item.topic] ?? item.question)),
  ].join('\n');

  function downloadAll() {
    const url = URL.createObjectURL(new Blob([allMarkdown], { type: 'text/markdown;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'briefready-review.md';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const message = [
    opening,
    ...questions.map((question, index) => (index + 1) + '. ' + (editedQuestions[question.topic] ?? question.question)),
    closing,
  ].join('\n\n');

  return (
    <section className="drafts" id="drafts">
      <a className="jump-drafts" href="#drafts">Jump to drafts</a>
      <div className="reviewtitle">
        <div>
          <h2>Drafts</h2>
          <p>Editable documents. Nothing is sent to your client.</p>
        </div>
      </div>
      <pre className="print-all">{allMarkdown}</pre>
      <div className="export-tools">
        <button className="copybtn" onClick={() => copy(allMarkdown, 'all')}>{copied === 'all' ? '✓ Copied' : <><Copy size={14} /> Copy all</>}</button>
        <button className="copybtn" onClick={downloadAll}>Download .md</button>
        <button className="copybtn" onClick={() => window.print()}>Print / Save PDF</button>
      </div>
      <Tabs.Root value={state.tab} onValueChange={value => dispatch({ type: 'tab', value })}>
        <Tabs.List className="tablist" aria-label="Draft documents">
          <Tabs.Trigger value="brief" aria-label="Project brief">Brief</Tabs.Trigger>
          <Tabs.Trigger value="checklist">Checklist</Tabs.Trigger>
          <Tabs.Trigger value="questions" aria-label="Client questions">Questions</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="brief" className="tabcontent">
          <div className="tabtoolbar">
            <span>Draft — editable</span>
            <div className="tabtoolbar-actions">
              {state.briefEdited && (
                <button className="copybtn" onClick={() => dispatch({ type: 'syncBrief', items })}>Reset brief to findings</button>
              )}
              <button className="copybtn" onClick={() => copy(state.brief, 'brief')}>{copied === 'brief' ? '✓ Copied' : <><Copy size={14} /> Copy brief</>}</button>
            </div>
          </div>
          <textarea
            aria-label="Editable project brief"
            value={state.brief}
            onChange={event => dispatch({ type: 'brief', value: event.target.value })}
          />
          <pre className="print-brief">{state.brief}</pre>
          <p className="contract">Draft for review. Not a contract or quote.</p>
        </Tabs.Content>
        <Tabs.Content value="checklist" className="tabcontent">
          <div className="tabtoolbar">
            <span>Scope review — editable</span>
            <button
              className="copybtn"
              onClick={() => copy([
                ...checklist.confirmed.map((item, index) => '[' + (state.checked.includes(item) ? 'x' : ' ') + '] ' + (editedChecklist[checklistKey(item, index)] ?? item)),
                ...checklist.pending.map(item => '[ ] ' + item),
              ].join('\n'), 'checklist')}
            >
              {copied === 'checklist' ? '✓ Copied' : <><Copy size={14} /> Copy checklist</>}
            </button>
          </div>
          <h3>Confirmed scope</h3>
          {checklist.confirmed.map((item, index) => {
            const key = checklistKey(item, index);
            return (
              <label className="checkrow" key={key}>
                <input
                  type="checkbox"
                  checked={state.checked.includes(item)}
                  onChange={event => dispatch({
                    type: 'check',
                    value: event.target.checked
                      ? [...state.checked, item]
                      : state.checked.filter(value => value !== item),
                  })}
                />
                <EditableSpan
                  initialText={editedChecklist[key] ?? item}
                  onCommit={val => setEditedChecklist(prev => ({ ...prev, [key]: val }))}
                />
              </label>
            );
          })}
          <h3>Still to confirm</h3>
          {checklist.pending.map((item, index) => <p className="pending" key={`${index}-${item}`}>{item}</p>)}
        </Tabs.Content>
        <Tabs.Content value="questions" className="tabcontent">
          <div className="tabtoolbar">
            <span>Prioritised — max 8</span>
            <button
              className="copybtn"
              onClick={() => copy(
                messageMode
                  ? message
                  : questions.map((question, index) => (index + 1) + '. [' + question.priority + '] ' + (editedQuestions[question.topic] ?? question.question)).join('\n'),
                'questions'
              )}
            >
              {copied === 'questions' ? '✓ Copied' : <><Copy size={14} /> Copy questions</>}
            </button>
          </div>
          <label className="message-switch">
            <input type="checkbox" checked={messageMode} onChange={event => setMessageMode(event.target.checked)} />
            Write as a message
          </label>
          {messageMode && (
            <div className="message-editors">
              <label>Opening<textarea value={opening} onChange={event => setOpening(event.target.value)} /></label>
              <label>Thank-you ending<textarea value={closing} onChange={event => setClosing(event.target.value)} /></label>
            </div>
          )}
          <ol className="questionlist">
            {questions.map((question, index) => (
              <li key={`${state.runId}-${question.topic}`}>
                <span className="qnum">{index + 1}</span>
                <EditableSpan
                  initialText={editedQuestions[question.topic] ?? question.question}
                  onCommit={val => setEditedQuestions(prev => ({ ...prev, [question.topic]: val }))}
                />
                <b className={'prio ' + question.priority}>{question.priority}</b>
              </li>
            ))}
          </ol>
        </Tabs.Content>
      </Tabs.Root>
    </section>
  );
}
