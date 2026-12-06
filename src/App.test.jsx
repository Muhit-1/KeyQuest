import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import App from './App';

const currentWord = () => {
  const label = screen.getByRole('group', { name: /Type the word/ }).getAttribute('aria-label');
  return label.match(/Type the word (\S+?)\./)[1];
};

const typeWord = () => {
  [...currentWord()].forEach((key) => act(() => { fireEvent.keyDown(window, { key }); }));
};

const startGame = () => fireEvent.click(screen.getByRole('button', { name: /Start game/ }));

describe('KeyQuest app', () => {
  it('shows the start screen with credit links to the author and the repo', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: /Start game/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Muhit' })).toHaveAttribute('href', 'https://github.com/muhit-1');
    const repo = screen.getByRole('link', { name: /source code on GitHub/i });
    expect(repo).toHaveAttribute('href', 'https://github.com/muhit-1/KeyQuest');
    expect(repo).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('opens and closes the how-to-play guide', () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole('button', { name: /How to play/ })[0]);
    const dialog = screen.getByRole('dialog', { name: /How to play/ });
    expect(within(dialog).getByText(/Daily challenge/)).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('switches to the daily mode', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Daily/ }));
    expect(screen.getByRole('button', { name: /today's challenge/i })).toBeInTheDocument();
    expect(screen.queryByText('Run length')).not.toBeInTheDocument();
  });

  it('plays a round: type four words, then the riddle opens with four options', () => {
    render(<App />);
    startGame();
    expect(screen.getByRole('region', { name: /On-screen keyboard/ })).toBeInTheDocument();
    for (let i = 0; i < 4; i += 1) typeWord();

    const riddle = screen.getByRole('dialog', { name: /Riddle time/ });
    expect(within(riddle).getAllByRole('button').filter((b) => /^\d\. /.test(b.getAttribute('aria-label') || ''))).toHaveLength(4);
  });

  it('answering the riddle by key shows the verdict and a continue button', () => {
    render(<App />);
    startGame();
    for (let i = 0; i < 4; i += 1) typeWord();
    act(() => { fireEvent.keyDown(window, { key: '1' }); });
    expect(screen.getByRole('button', { name: /Continue|See results/ })).toBeInTheDocument();
    expect(screen.getByText(/Your clues/)).toBeInTheDocument();
  });

  it('pauses with Esc and resumes from the dialog', () => {
    render(<App />);
    startGame();
    act(() => { fireEvent.keyDown(window, { key: 'Escape' }); });
    const dialog = screen.getByRole('dialog', { name: /Take a breath/ });
    fireEvent.click(within(dialog).getByRole('button', { name: /Resume/ }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('can be muted from the top bar', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Mute sound/ }));
    expect(screen.getByRole('button', { name: /Unmute sound/ })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: /Unmute sound/ }));
  });

  it('quits back to the menu', () => {
    render(<App />);
    startGame();
    fireEvent.click(screen.getByRole('button', { name: /Quit/ }));
    expect(screen.getByRole('button', { name: /Start game/ })).toBeInTheDocument();
  });
});
