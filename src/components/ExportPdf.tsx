import { useState } from 'react';
import { savePdf, type PdfBuilder } from '../exportPdf';

/** Builds a PDF of the current plan on the device and saves or shares it. */
export default function ExportPdfButton({ name, build }: { name: string; build: () => Promise<PdfBuilder> }) {
  const [state, setState] = useState<{ busy: boolean; msg: string; ok: boolean }>({ busy: false, msg: '', ok: true });

  async function go() {
    setState({ busy: true, msg: '', ok: true });
    try {
      const b = await build();
      const msg = await savePdf(b, name);
      setState({ busy: false, msg, ok: true });
    } catch (e) {
      // Closing the share sheet without choosing anything is not an error worth showing.
      const text = e instanceof Error ? e.message : '';
      if (/cancel|dismiss/i.test(text)) setState({ busy: false, msg: '', ok: true });
      else setState({ busy: false, msg: 'Could not make the PDF.', ok: false });
    }
    setTimeout(() => setState((s) => ({ ...s, msg: '' })), 4000);
  }

  return (
    <div style={{ display: 'inline-block' }}>
      <button className="share" onClick={go} disabled={state.busy} style={{ marginLeft: 8 }}>
        {state.busy ? 'Making PDF...' : 'Export PDF'}
      </button>
      {state.msg && <span className={state.ok ? 'toast' : 'bad'} style={{ fontSize: 13, marginLeft: 10 }}>{state.msg}</span>}
    </div>
  );
}
