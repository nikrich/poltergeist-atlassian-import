// Atlassian Import plugin for Poltergeist. Renderer-only: all work is HTTP to
// the sidecar via api.sidecar.request (the /v1/import backend stays in core).
// Framework-free contract: export mount(el, api); we bundle our own React.

import { useCallback, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { readTheme } from './ui/theme.js';
import { ConfluenceBrowse } from './ui/ConfluenceBrowse.jsx';
import { JiraBrowse } from './ui/JiraBrowse.jsx';
import { SelectionBar, runImport } from './ui/SelectionBar.jsx';

const selectionKey = (item) => `${item.kind}:${item.site}:${item.id ?? item.key ?? ''}`;

class NotConfigured extends Error {}

function ImportApp({ api }) {
  const theme = useMemo(() => readTheme(api), [api]);
  const [tab, setTab] = useState('confluence');
  const [selection, setSelection] = useState(new Map());
  const [notConfigured, setNotConfigured] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(null);
  const [summary, setSummary] = useState(null);

  // Wraps the sidecar bridge: returns data, or throws. A 409 flips the
  // not-configured state (Atlassian connector missing).
  const call = useCallback(
    async (method, path, body) => {
      const res = await api.sidecar.request(method, path, body);
      if (res.ok) return res.data;
      if (res.status === 409) {
        setNotConfigured(true);
        throw new NotConfigured(res.error);
      }
      throw new Error(res.error || 'request failed');
    },
    [api],
  );

  const isSelected = (item) => selection.has(selectionKey(item));
  const onToggle = (item) => {
    setSummary(null);
    setSelection((prev) => {
      const next = new Map(prev);
      const k = selectionKey(item);
      if (next.has(k)) next.delete(k);
      else next.set(k, item);
      return next;
    });
  };

  const doImport = async () => {
    const items = [...selection.values()];
    if (!items.length) return;
    setImporting(true);
    setSummary(null);
    try {
      const results = await runImport(items, call, (done, total, current) =>
        setProgress(`${done + 1}/${total} — importing ${current.key ?? current.id}…`),
      );
      const keep = new Map();
      results.forEach((r, i) => { if (!r.ok) keep.set(selectionKey(items[i]), items[i]); });
      setSelection(keep);
      const failed = results.filter((r) => !r.ok).length;
      const ok = results.length - failed;
      setSummary(failed ? `imported ${ok} · ${failed} failed (still selected)` : `imported ${ok} ✓`);
    } catch (e) {
      if (!(e instanceof NotConfigured)) setSummary(`import failed: ${String(e?.message ?? e)}`);
    } finally {
      setImporting(false);
      setProgress(null);
    }
  };

  const tabBtn = (key, label) => (
    <button
      onClick={() => setTab(key)}
      style={{
        background: 'transparent', border: 'none', cursor: 'pointer', padding: '6px 14px',
        fontSize: 12, fontWeight: tab === key ? 600 : 400,
        color: tab === key ? theme.ink0 : theme.ink2,
        borderBottom: `2px solid ${tab === key ? theme.neon : 'transparent'}`, marginBottom: -1,
      }}
    >
      {label}
    </button>
  );

  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14, height: '100%', boxSizing: 'border-box', color: theme.ink0, fontFamily: 'inherit' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <span style={{ fontSize: 16, fontWeight: 600 }}>import</span>
        <span style={{ fontSize: 11, color: theme.ink2 }}>pull Confluence pages + Jira issues into your vault</span>
      </div>

      {notConfigured ? (
        <div style={{ border: `1px solid ${theme.hairline}`, background: theme.vellum, borderRadius: 10, padding: 24, textAlign: 'center', color: theme.ink1, fontSize: 13, lineHeight: 1.6 }}>
          <div style={{ fontSize: 15, marginBottom: 8, color: theme.ink0 }}>Atlassian connector not configured</div>
          Configure the Jira / Confluence connector in <strong>Settings → Connectors</strong>, then reopen this tab.
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', gap: 4, borderBottom: `1px solid ${theme.hairline}` }}>
            {tabBtn('confluence', 'confluence')}
            {tabBtn('jira', 'jira')}
          </div>

          <SelectionBar
            theme={theme}
            count={selection.size}
            importing={importing}
            progress={progress}
            summary={summary}
            onImport={() => void doImport()}
            onClear={() => { setSelection(new Map()); setSummary(null); }}
          />

          <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
            {tab === 'confluence' ? (
              <ConfluenceBrowse theme={theme} call={call} isSelected={isSelected} onToggle={onToggle} />
            ) : (
              <JiraBrowse theme={theme} call={call} isSelected={isSelected} onToggle={onToggle} />
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function mount(el, api) {
  const root = createRoot(el);
  root.render(<ImportApp api={api} />);
  return () => root.unmount();
}
