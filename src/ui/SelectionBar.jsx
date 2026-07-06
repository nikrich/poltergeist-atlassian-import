// Import the selected items, one POST per item (each a valid 1-item batch for
// /v1/import), with live progress. Failed items stay selected for retry.
export async function runImport(items, call, onProgress) {
  const results = [];
  for (let i = 0; i < items.length; i++) {
    onProgress(i, items.length, items[i]);
    try {
      const data = await call('POST', '/v1/import', { items: [items[i]] }); // ImportResponse {results:[ImportItemResult]}
      results.push(data?.results?.[0] ?? { ok: false, error: 'no result' });
    } catch (e) {
      results.push({ ok: false, error: String(e?.message ?? e) });
    }
  }
  return results;
}

export function SelectionBar({ theme, count, importing, progress, summary, onImport, onClear }) {
  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
        background: theme.vellum, border: `1px solid ${theme.hairline}`, borderRadius: 10,
      }}
    >
      <span style={{ fontSize: 12.5, color: theme.ink1 }}>
        {progress ? progress : summary ? summary : `${count} selected`}
      </span>
      <div style={{ flex: 1 }} />
      {count > 0 && !importing && (
        <button onClick={onClear} style={{ background: 'transparent', border: 'none', color: theme.ink2, fontSize: 11, cursor: 'pointer' }}>
          clear
        </button>
      )}
      <button
        onClick={onImport}
        disabled={count === 0 || importing}
        style={{
          background: theme.neon, color: '#0E0F12', border: 'none', borderRadius: 6,
          fontSize: 12.5, fontWeight: 700, padding: '8px 16px',
          cursor: count === 0 || importing ? 'not-allowed' : 'pointer',
          opacity: count === 0 || importing ? 0.4 : 1,
        }}
      >
        {importing ? 'importing…' : `import ${count || ''}`.trim()}
      </button>
    </div>
  );
}
