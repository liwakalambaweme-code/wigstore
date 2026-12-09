import { useId, useRef } from 'react';

// variant: 'primary' | 'secondary' | 'tertiary'
// status:  'idle' | 'loading' | 'success' | 'error'   (the page decides, the button shows it)
// error:   text shown right under the button
export default function Button({
  variant = 'primary', status = 'idle', error = '', locked = false,
  onClick, children, type = 'button', ...rest
}) {
  const errorId = useId();
  const lastError = useRef('');
  if (error) lastError.current = error;            // keep the words while the message slides closed

  const busy = status === 'loading';
  const disabled = busy || locked || status === 'success';

  function handle(e) {
    if (disabled) { e.preventDefault(); return; }  // locked means locked, whatever the user does
    onClick?.(e);
  }

  return (
    <div className="pbtn-wrap">
      <button
        type={type}
        className={`pbtn ${variant}`}
        data-status={status}
        data-locked={disabled}
        aria-disabled={disabled}
        aria-busy={busy}
        aria-describedby={error ? errorId : undefined}
        onClick={handle}
        {...rest}
      >
        <span className="pbtn-label">{children}</span>
        <span className="pbtn-icon" aria-hidden="true">
          <svg className="pbtn-spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="8.5" opacity="0.25" />
            <path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5" />
          </svg>
          <svg className="pbtn-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5.5 12.5l4.2 4.2L18.5 7.5" pathLength="1" />
          </svg>
        </span>
        <span className="sr-only" aria-live="polite">
          {busy ? 'Working' : status === 'success' ? 'Done' : ''}
        </span>
      </button>

      <div className="pbtn-error" data-open={Boolean(error)}>
        <div>
          <p id={errorId} role={error ? 'alert' : undefined}>{error || lastError.current}</p>
        </div>
      </div>
    </div>
  );
}
