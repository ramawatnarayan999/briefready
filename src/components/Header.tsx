type Props = { theme: 'light' | 'dark'; onToggle: () => void; apiConfigured?: boolean };

export default function Header({ theme, onToggle, apiConfigured = Boolean(import.meta.env.VITE_API_URL) }: Props) {
  return (
    <header>
      <a className="brand" href="#" aria-label="BriefReady home">
        <span className="brandmark" aria-hidden="true"><i /><i /><i /></span>
        <span>BriefReady</span>
      </a>
      <nav className="headlinks" aria-label="Page information">
        <span className="browser-status"><i />{apiConfigured ? 'API-connected analysis' : 'Browser-based analysis'}</span>
        <a className="privacy-pill" href="#privacy">Private by design</a>
        <button
          className="theme-toggle"
          type="button"
          onClick={onToggle}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-pressed={theme === 'dark'}
        >
          {theme === 'dark' ? 'Light' : 'Dark'} mode
        </button>
      </nav>
    </header>
  );
}
