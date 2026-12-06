import React from 'react';
import { createPortal } from 'react-dom';

/**
 * Screen-reader announcements. Rendered into <body>, outside #root, so it
 * keeps working while a modal makes the app itself inert.
 */
const Announcer = ({ message }) =>
  createPortal(
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {message}
    </div>,
    document.body
  );

export default Announcer;
