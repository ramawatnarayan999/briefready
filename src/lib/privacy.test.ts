import { describe, expect, it } from 'vitest';
import { getPrivacyNotice } from './privacy';

describe('privacy mode notices', () => {
  it('shows local-only mode with AI off', () => {
    expect(getPrivacyNotice(false, null, false)).toBe('AI help is off. This test version runs in your browser. Nothing you paste is sent anywhere.');
  });
  it('shows server rule-only mode with AI off', () => {
    expect(getPrivacyNotice(true, { provider: 'groq', ai_available: true, ai_notice: '', zdr_confirmed: false }, false)).toBe('AI help is off. Your text is sent to the BriefReady server for rule-based analysis. The server does not store it.');
  });
  it('shows the outside provider when AI is on', () => {
    expect(getPrivacyNotice(true, { provider: 'groq', ai_available: true, ai_notice: '', zdr_confirmed: false }, true)).toBe('AI help is on. A masked copy of your text goes to Groq, an outside company.');
  });
});
