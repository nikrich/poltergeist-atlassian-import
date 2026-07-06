import { useCallback, useEffect, useState } from 'react';
import { inputStyle } from './theme.js';

// Browse Confluence: pick a space, drill folders/pages, or search by title.
// Pages are selectable; folders are navigation-only.
export function ConfluenceBrowse({ theme, call, isSelected, onToggle }) {
  const [spaces, setSpaces] = useState([]);
  const [space, setSpace] = useState(null); // {site, key}
  const [stack, setStack] = useState([]); // breadcrumb of {id, title}
  const [pages, setPages] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const input = inputStyle(theme);

  useEffect(() => {
    call('GET', '/v1/import/confluence/spaces')
      .then((list) => {
        setSpaces(list ?? []);
        if (list?.length && !space) setSpace({ site: list[0].site, key: list[0].key });
      })
      .catch(() => {});
  }, [call]);

  const parentId = stack.length ? stack[stack.length - 1].id : null;

  const loadPages = useCallback(
    async (append) => {
      if (!space) return;
      setLoading(true);
      try {
        const p = new URLSearchParams({ site: space.site, space: space.key, limit: '25' });
        if (parentId) p.set('parent', parentId);
        if (append && cursor) p.set('cursor', cursor);
        const res = await call('GET', `/v1/import/confluence/pages?${p.toString()}`);
        setPages((prev) => (append ? [...prev, ...(res.items ?? [])] : res.items ?? []));
        setCursor(res.nextCursor ?? null);
      } finally {
        setLoading(false);
      }
    },
    [space, parentId, cursor, call],
  );

  useEffect(() => {
    if (space && !searchResults) void loadPages(false);
    // eslint-disable-next-line
  }, [space, parentId]);

  const runSearch = async () => {
    if (!query.trim()) {
      setSearchResults(null);
      return;
    }
    setLoading(true);
    try {
      setSearchResults(await call('GET', `/v1/import/confluence/search?q=${encodeURIComponent(query.trim())}`));
    } finally {
      setLoading(false);
    }
  };

  const rows = searchResults ?? pages;

  const pageItem = (pg) => ({ kind: 'confluence_page', site: pg.site, id: pg.id });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, flex: 1 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <select
          style={{ ...input, minWidth: 180 }}
          value={space ? `${space.site}::${space.key}` : ''}
          onChange={(e) => {
            const [site, key] = e.target.value.split('::');
            setSpace({ site, key });
            setStack([]);
            setSearchResults(null);
            setQuery('');
          }}
        >
          {spaces.map((s) => (
            <option key={`${s.site}::${s.key}`} value={`${s.site}::${s.key}`}>
              {s.name} · {s.context}
            </option>
          ))}
        </select>
        <input
          style={{ ...input, flex: 1 }}
          placeholder="search pages by title…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void runSearch()}
        />
        {searchResults && (
          <button
            onClick={() => { setSearchResults(null); setQuery(''); }}
            style={{ background: theme.fog, border: 'none', color: theme.ink1, borderRadius: 6, fontSize: 11, padding: '6px 10px', cursor: 'pointer' }}
          >
            clear
          </button>
        )}
      </div>

      {!searchResults && stack.length > 0 && (
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 11, color: theme.ink2, flexWrap: 'wrap' }}>
          <button onClick={() => setStack([])} style={{ background: 'none', border: 'none', color: theme.ink2, cursor: 'pointer', padding: 0 }}>root</button>
          {stack.map((s, i) => (
            <span key={s.id}>
              {' / '}
              <button onClick={() => setStack(stack.slice(0, i + 1))} style={{ background: 'none', border: 'none', color: theme.ink1, cursor: 'pointer', padding: 0 }}>{s.title}</button>
            </span>
          ))}
        </div>
      )}

      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {rows.map((pg) => {
          const isFolder = pg.type === 'folder';
          const item = pageItem(pg);
          const selected = !isFolder && isSelected(item);
          return (
            <div
              key={`${pg.site}:${pg.id}`}
              style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '7px 9px', borderRadius: 6,
                background: selected ? theme.fog : 'transparent',
                cursor: isFolder ? 'pointer' : 'default',
                borderBottom: `1px solid ${theme.hairline}`,
              }}
              onClick={() => { if (isFolder) { setStack([...stack, { id: pg.id, title: pg.title }]); } }}
            >
              {isFolder ? (
                <span style={{ color: theme.ink2, fontSize: 13, width: 16 }}>▸</span>
              ) : (
                <input type="checkbox" checked={selected} onChange={() => onToggle(item)} onClick={(e) => e.stopPropagation()} />
              )}
              <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: theme.ink0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {pg.title}
              </span>
              {pg.hasChildren && !isFolder && <span style={{ fontSize: 10, color: theme.ink2 }}>has children</span>}
              {pg.updatedAt && <span style={{ fontSize: 10, color: theme.ink2 }}>{pg.updatedAt.slice(0, 10)}</span>}
            </div>
          );
        })}
        {rows.length === 0 && !loading && <div style={{ fontSize: 12, color: theme.ink2, padding: 8 }}>no pages here.</div>}
        {loading && <div style={{ fontSize: 12, color: theme.ink2, padding: 8 }}>loading…</div>}
        {!searchResults && cursor && (
          <button onClick={() => void loadPages(true)} style={{ alignSelf: 'flex-start', background: theme.vellum, border: `1px solid ${theme.hairline}`, color: theme.ink1, borderRadius: 6, fontSize: 11, padding: '5px 12px', cursor: 'pointer', marginTop: 6 }}>
            load more
          </button>
        )}
      </div>
    </div>
  );
}
