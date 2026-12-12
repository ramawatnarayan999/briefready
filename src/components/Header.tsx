type Props = { theme: 'light' | 'dark'; onToggle: () => void };

export default function Header({ theme, onToggle }: Props) {
  return (
    <header>
      <a className="brand" href="#" aria-label="BriefReady home">
        <span className="brandmark" aria-hidden="true"><i /><i /><i /></span>
        <span>BriefReady</span>
      </a>
      <nav className="headlinks" aria-label="Page information">
        <a href="#how">How it works</a>
        <a href="#privacy">Privacy</a>
        <button className="theme-toggle" type="button" onClick={onToggle}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-pressed={theme === 'dark'}>
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </nav>
    </header>
  );
}
