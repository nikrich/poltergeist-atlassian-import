import { useEffect, useState } from 'react';
import { inputStyle } from './theme.js';

// Browse Jira: search issues (empty query = the connector's default "my issues"
// JQL). Each issue is selectable.
export function JiraBrowse({ theme, call, isSelected, onToggle }) {
  const [query, setQuery] = useState('');
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const input = inputStyle(theme);

  const load = async (q) => {
    setLoading(true);
    try {
      const path = `/v1/import/jira/issues${q ? `?q=${encodeURIComponent(q)}` : ''}`;
      setIssues((await call('GET', path)) ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load('');
    // eslint-disable-next-line
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, flex: 1 }}>
      <input
        style={input}
        placeholder="search issues (JQL or text)… Enter to run"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && void load(query.trim())}
      />
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {issues.map((iss) => {
          const item = { kind: 'jira_issue', site: iss.site, key: iss.key };
          const selected = isSelected(item);
          return (
            <label
              key={`${iss.site}:${iss.key}`}
              style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '7px 9px', borderRadius: 6,
                background: selected ? theme.fog : 'transparent', cursor: 'pointer',
                borderBottom: `1px solid ${theme.hairline}`,
              }}
            >
              <input type="checkbox" checked={selected} onChange={() => onToggle(item)} />
              <span style={{ fontFamily: 'monospace', fontSize: 11, color: theme.ink2, width: 92, flexShrink: 0 }}>{iss.key}</span>
              <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: theme.ink0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{iss.summary}</span>
              {iss.status && <span style={{ fontSize: 10, color: theme.ink2 }}>{iss.status}</span>}
            </label>
          );
        })}
        {issues.length === 0 && !loading && <div style={{ fontSize: 12, color: theme.ink2, padding: 8 }}>no issues.</div>}
        {loading && <div style={{ fontSize: 12, color: theme.ink2, padding: 8 }}>loading…</div>}
      </div>
    </div>
  );
}
