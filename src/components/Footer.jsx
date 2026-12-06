import React from 'react';
import Icon from './Icon';
import { LINKS, TEXTS } from '../constants/texts';

/** Credit in the bottom-right corner, linking to the author and the repository. */
const Footer = () => (
  <footer className="foot">
    <span>{TEXTS.FOOT_PREFIX}</span>
    <a href={LINKS.AUTHOR_URL} target="_blank" rel="noopener noreferrer" className="foot__author">
      {LINKS.AUTHOR_NAME}
    </a>
    <a
      href={LINKS.REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="foot__gh"
      aria-label="KeyQuest source code on GitHub"
      title="View source on GitHub"
    >
      <Icon name="github" size={16} />
    </a>
  </footer>
);

export default Footer;
