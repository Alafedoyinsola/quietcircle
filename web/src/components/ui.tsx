import type { ReactNode } from 'react';

import { EXPLORER } from '../lib/config';
import type { Reveal } from '../lib/useReveal';
import type { TxState } from '../lib/useTx';

export function TxStatus({ state }: { state: TxState }) {
  if (state.status === 'idle') return null;
  if (state.status === 'pending') return <p className="status pending">{state.label}… confirm in your wallet</p>;
  if (state.status === 'error')
    return (
      <p className="status error">
        {state.label} failed: {state.message}
      </p>
    );
  return (
    <p className="status done">
      {state.label} confirmed ·{' '}
      <a href={`${EXPLORER}/tx/${state.hash}`} target="_blank" rel="noreferrer">
        view transaction
      </a>
    </p>
  );
}

/** An encrypted value: a lock until the user clicks Decrypt. */
export function Secret<T extends bigint | boolean>({
  label,
  reveal,
  onDecrypt,
  render,
  hint,
}: {
  label: string;
  reveal: Reveal<T>;
  onDecrypt: () => void;
  render: (value: T) => ReactNode;
  hint?: string;
}) {
  return (
    <div className="secret">
      <span className="secret-label">{label}</span>
      <span className="secret-value">
        {reveal.status === 'shown' && render(reveal.value)}
        {reveal.status === 'hidden' && <span className="lock">🔒 encrypted</span>}
        {reveal.status === 'signing' && <span className="muted">confirm in your wallet…</span>}
        {reveal.status === 'decrypting' && <span className="muted">decrypting…</span>}
        {reveal.status === 'empty' && <span className="muted">nothing yet</span>}
        {reveal.status === 'error' && <span className="error-text">{reveal.message}</span>}
      </span>
      {!['shown', 'signing', 'decrypting'].includes(reveal.status) && (
        <button className="link" onClick={onDecrypt}>
          Decrypt
        </button>
      )}
      {hint && <span className="secret-hint">{hint}</span>}
    </div>
  );
}

export function Card({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="card">
      <header className="card-head">
        <h2>{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  );
}
