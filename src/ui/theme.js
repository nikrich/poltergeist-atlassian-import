// Read the host's CSS custom properties (passed via api.theme) with dark
// fallbacks, so the plugin blends into Poltergeist in either theme.
export function readTheme(api) {
  const t = api.theme ?? {};
  const v = (name, fallback) => (t[name] && t[name] !== '' ? t[name] : fallback);
  return {
    paper: v('--paper', '#0E0F12'),
    vellum: v('--vellum', '#16181D'),
    fog: v('--fog', '#22252C'),
    hairline: v('--hairline', '#22252C'),
    ink0: v('--ink-0', '#E8E6E3'),
    ink1: v('--ink-1', '#A8A6A3'),
    ink2: v('--ink-2', '#6B6966'),
    neon: v('--neon', '#B8F53D'),
    moss: v('--moss', '#5A8A4A'),
    oxblood: v('--oxblood', '#B33A3A'),
  };
}

// Shared input style factory.
export function inputStyle(theme) {
  return {
    background: theme.paper,
    border: `1px solid ${theme.hairline}`,
    borderRadius: 6,
    color: theme.ink0,
    fontSize: 12.5,
    padding: '7px 9px',
    outline: 'none',
    fontFamily: 'inherit',
  };
}
