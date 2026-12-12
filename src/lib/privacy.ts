export type PrivacyHealth = { provider: string; ai_available: boolean; ai_notice: string; zdr_confirmed: boolean; model?: string } | null;

export function getPrivacyNotice(apiConfigured: boolean, health: PrivacyHealth, aiOn: boolean): string {
  if (aiOn) { const provider = health?.provider?.toLowerCase() === 'groq' ? 'Groq' : health?.provider || 'the configured AI provider'; return `AI help is on. A masked copy of your text goes to ${provider}, an outside company.`; }
  if (!apiConfigured) return 'AI help is off. This test version runs in your browser. Nothing you paste is sent anywhere.';
  return 'AI help is off. Your text is sent to the BriefReady server for rule-based analysis. The server does not store it.';
}
