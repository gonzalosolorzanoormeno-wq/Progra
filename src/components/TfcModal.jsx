import { useEffect, useId, useRef } from 'react';

export default function TfcModal({
  title,
  eyebrow,
  children,
  onClose,
  footer,
  size = '',
}) {
  const titleId = useId();
  const dialog = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement;
    const node = dialog.current;
    node?.focus();
    function keyboard(event) {
      if (event.key === 'Escape') close.current();
      if (event.key === 'Tab') {
        const elements = [
          ...node.querySelectorAll(
            'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]'
          ),
        ];
        if (!elements.length) {
          event.preventDefault();
          return;
        }
        if (
          event.shiftKey &&
          (document.activeElement === elements[0] || document.activeElement === node)
        ) {
          event.preventDefault();
          elements.at(-1).focus();
        } else if (
          !event.shiftKey &&
          (document.activeElement === elements.at(-1) || document.activeElement === node)
        ) {
          event.preventDefault();
          elements[0].focus();
        }
      }
    }
    node?.addEventListener('keydown', keyboard);
    return () => {
      node?.removeEventListener('keydown', keyboard);
      previous?.focus();
    };
  }, []);
  return (
    <div className="tfc-modal-backdrop" onMouseDown={onClose}>
      <div
        className={`tfc-modal ${size}`}
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="tfc-modal-head">
          <div>
            {eyebrow && <div className="tfc-eyebrow">{eyebrow}</div>}
            <h2 id={titleId}>{title}</h2>
          </div>
          <button className="tfc-icon-btn" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </div>
        <div className="tfc-modal-body">{children}</div>
        {footer && <div className="tfc-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}
