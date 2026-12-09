import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';

/** Shares a plain-text summary of a result (Android share sheet; clipboard in a browser). */
export default function ShareButton({ title, text }: { title: string; text: string }) {
  const [note, setNote] = useState('');

  async function go() {
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({ title, text, dialogTitle: 'Share result' });
        return;
      }
      if (navigator.share) { await navigator.share({ title, text }); return; }
      await navigator.clipboard.writeText(text);
      setNote('Copied');
      setTimeout(() => setNote(''), 2000);
    } catch {
      /* the user closed the share sheet */
    }
  }

  return (
    <div>
      <button className="share" onClick={go}>Share result</button>
      {note && <span className="toast">{note}</span>}
    </div>
  );
}
