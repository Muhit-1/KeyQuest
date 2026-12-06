import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon';

let openCount = 0;
/** True while any modal is open. The app uses it to leave Esc alone. */
export const isModalOpen = () => openCount > 0;

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

/**
 * One dialog for the whole app: focus moves in and is trapped, Esc and the
 * backdrop close it (unless `closable` is false), the page behind is inert,
 * and focus returns to whatever opened it.
 */
const Modal = ({
  open,
  onClose,
  eyebrow,
  title,
  headerExtra = null,
  wide = false,
  closable = true,
  tone = 'default',
  footer = null,
  describedBy,
  children
}) => {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const titleId = useRef(`modal-title-${Math.random().toString(36).slice(2, 8)}`).current;

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const root = document.getElementById('root');
    openCount += 1;
    if (root) root.setAttribute('inert', '');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const dialog = dialogRef.current;
    const target = dialog?.querySelector('[data-autofocus]') || dialog;
    target?.focus({ preventScroll: true });

    const onKeyDown = (event) => {
      if (event.key === 'Escape' && closable) {
        event.preventDefault();
        closeRef.current?.();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const items = [...dialog.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      openCount -= 1;
      if (openCount === 0 && root) root.removeAttribute('inert');
      document.body.style.overflow = prevOverflow;
      if (previous && typeof previous.focus === 'function' && document.contains(previous)) previous.focus({ preventScroll: true });
    };
  }, [open, closable]);

  if (!open) return null;

  return createPortal(
    <div
      className="scrim"
      onMouseDown={(event) => {
        if (closable && event.target === event.currentTarget) closeRef.current?.();
      }}
    >
      <div
        ref={dialogRef}
        className={`modal${wide ? ' modal--wide' : ''} modal--${tone}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        tabIndex={-1}
      >
        <div className="modal__hd">
          <div className="modal__titles">
            {eyebrow && <p className="modal__eyebrow">{eyebrow}</p>}
            <h2 className="modal__title" id={titleId}>{title}</h2>
          </div>
          {headerExtra}
          {closable && (
            <button type="button" className="modal__x" onClick={() => closeRef.current?.()} aria-label="Close dialog">
              <Icon name="close" size={18} />
            </button>
          )}
        </div>
        <div className="modal__bd">{children}</div>
        {footer && <div className="modal__ft">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};

export default Modal;
