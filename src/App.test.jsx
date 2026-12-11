import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import App from './App';
import { REPEAT_ARM_MS } from './components/OverScreen';

const currentPassage = () => {
  const label = screen.getByRole('group', { name: /Type this passage/ }).getAttribute('aria-label');
  return label.match(/Type this passage: (.*)\. \d+ of \d+ characters typed\./)[1];
};

const typePassage = () => {
  [...currentPassage()].forEach((key) => act(() => { fireEvent.keyDown(window, { key }); }));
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

  it('lists the four steps on the start screen', () => {
    render(<App />);
    ['Type the words', 'Pick your style', 'Chain your combo', 'Take it to the top'].forEach((title) => {
      expect(screen.getByText(title)).toBeInTheDocument();
    });
  });

  it('opens and closes the how-to-play guide', () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole('button', { name: /How to play/ })[0]);
    const dialog = screen.getByRole('dialog', { name: /How to play/ });
    expect(within(dialog).getByText(/Daily challenge/)).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('switches to the daily mode and swaps the run length for the daily info', () => {
    render(<App />);
    expect(screen.getByRole('group', { name: 'Run length' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Daily/ }));
    expect(screen.getByRole('button', { name: /Play daily/i })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Run length' })).not.toBeInTheDocument();
    expect(screen.getByText(/day streak/)).toBeInTheDocument();
  });

  it('shows the clock and lives in the top bar and none of the old extras', () => {
    render(<App />);
    startGame();
    const bar = screen.getByRole('banner');
    expect(within(bar).getByText('1:00')).toBeInTheDocument();
    expect(within(bar).getByRole('img', { name: /lives left/ })).toBeInTheDocument();
    expect(screen.queryByText(/Round \d+ of/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Word \d+ of/)).not.toBeInTheDocument();
  });

  it('plays a round: type the passage, then the riddle opens with four options', () => {
    render(<App />);
    startGame();
    expect(screen.getByRole('region', { name: /On-screen keyboard/ })).toBeInTheDocument();
    typePassage();

    const riddle = screen.getByRole('dialog', { name: /Riddle time/ });
    expect(within(riddle).getAllByRole('button').filter((b) => /^\d\. /.test(b.getAttribute('aria-label') || ''))).toHaveLength(4);
  });

  it('the on-screen space key and punctuation keys exist', () => {
    render(<App />);
    startGame();
    ['Space', 'Comma', 'Period', 'Question mark', 'Apostrophe', 'Colon', 'Hyphen', 'Exclamation mark', 'Shift'].forEach((name) => {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    });
  });

  it('the on-screen Shift key turns the keycaps into capitals for one letter', () => {
    render(<App />);
    startGame();
    const q = screen.getByRole('button', { name: 'Key Q' });
    const shift = screen.getByRole('button', { name: 'Shift' });
    expect(q).toHaveTextContent('q');
    expect(shift).toHaveAttribute('aria-pressed', 'false');
    fireEvent.pointerDown(shift);
    expect(shift).toHaveAttribute('aria-pressed', 'true');
    expect(q).toHaveTextContent('Q');
    fireEvent.pointerDown(q);
    expect(shift).toHaveAttribute('aria-pressed', 'false');
    expect(q).toHaveTextContent('q');
  });

  it('a wrong-case key is a mistake and the live accuracy drops', () => {
    render(<App />);
    startGame();
    const first = currentPassage()[0];
    act(() => { fireEvent.keyDown(window, { key: first.toLowerCase() }); });
    expect(screen.getByLabelText(/Accuracy 0 percent/)).toBeInTheDocument();
    act(() => { fireEvent.keyDown(window, { key: first }); });
    expect(screen.getByLabelText(/Accuracy 50 percent/)).toBeInTheDocument();
  });

  it('shows speed and accuracy under the passage while playing', () => {
    render(<App />);
    startGame();
    expect(screen.getByLabelText(/Speed .* words per minute/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Accuracy 100 percent/)).toBeInTheDocument();
  });

  it('the passage is hidden in the riddle until you peek', () => {
    render(<App />);
    startGame();
    const passage = currentPassage();
    typePassage();
    const riddle = screen.getByRole('dialog', { name: /Riddle time/ });
    expect(within(riddle).queryByText(passage)).not.toBeInTheDocument();
    fireEvent.click(within(riddle).getByRole('button', { name: /Peek at the passage/ }));
    expect(within(riddle).getByText(passage)).toBeInTheDocument();
  });

  it('answering the riddle by key shows the verdict and a continue button', () => {
    render(<App />);
    startGame();
    typePassage();
    act(() => { fireEvent.keyDown(window, { key: '1' }); });
    expect(screen.getByRole('button', { name: /Continue|See results/ })).toBeInTheDocument();
  });

  it('pauses with Esc and resumes from the dialog', () => {
    render(<App />);
    startGame();
    act(() => { fireEvent.keyDown(window, { key: 'Escape' }); });
    const dialog = screen.getByRole('dialog', { name: /Take a breath/ });
    fireEvent.click(within(dialog).getByRole('button', { name: /Resume/ }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('pause, restart and quit are icon-only buttons with accessible names', () => {
    render(<App />);
    startGame();
    ['Pause', 'Restart', 'Quit'].forEach((name) => {
      const button = screen.getByRole('button', { name });
      expect(button).toHaveClass('btn--icon');
      expect(button).toHaveAttribute('title', name);
    });
  });

  it('can be muted from the top bar', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Mute sound/ }));
    expect(screen.getByRole('button', { name: /Unmute sound/ })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: /Unmute sound/ }));
  });

  it('offers only 1, 2 and 5 minute runs', () => {
    render(<App />);
    const group = screen.getByRole('group', { name: 'Run length' });
    expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual(['1 min', '2 min', '5 min']);
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
  });

  it('shows a separate scoreboard for each run length', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '2 min' }));
    fireEvent.click(screen.getByRole('button', { name: /Scores/ }));
    const board = screen.getByRole('dialog', { name: /Top scores/ });
    expect(within(board).getByRole('button', { name: '2 min' })).toHaveAttribute('aria-pressed', 'true');
    ['1 min', '5 min', 'Daily'].forEach((name) => expect(within(board).getByRole('button', { name })).toBeInTheDocument());
  });

  it('gives the daily one scored try: no restart, ending is confirmed, replays are practice', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Daily/ }));
    fireEvent.click(screen.getByRole('button', { name: /Play daily/ }));
    act(() => { fireEvent.keyDown(window, { key: currentPassage()[0] }); });
    expect(screen.queryByRole('button', { name: 'Restart' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Quit' }));
    const dialog = screen.getByRole('dialog', { name: /Take a breath/ });
    expect(within(dialog).getByText(/one scored try/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: /End run/ }));
    expect(screen.getByText('Run ended')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Play again/ }));
    expect(screen.getByRole('button', { name: 'Restart' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Quit' }));
    expect(screen.getByRole('button', { name: /Practice daily/ })).toBeInTheDocument();
  });

  const startFlow = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Flow' }));
    startGame();
  };
  const press = (key) => act(() => { fireEvent.keyDown(window, { key }); });

  it('Flow shows a report after a passage, with repeat and new passage buttons', () => {
    render(<App />);
    startFlow();
    expect(screen.queryByRole('img', { name: /lives left/ })).not.toBeInTheDocument();
    const first = currentPassage();
    typePassage();
    const report = screen.getByRole('dialog', { name: 'Passage clear' });
    fireEvent.click(within(report).getByRole('button', { name: /Repeat passage/ }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(currentPassage()).toBe(first);
    typePassage();
    fireEvent.click(screen.getByRole('button', { name: /New passage/ }));
    expect(currentPassage()).not.toBe(first);
  });

  it('Flow works from the keyboard: R repeats, Enter takes a new passage', () => {
    render(<App />);
    startFlow();
    const first = currentPassage();
    typePassage();
    press(' ');
    expect(screen.getByRole('dialog', { name: 'Passage clear' })).toBeInTheDocument();
    press('r');
    expect(currentPassage()).toBe(first);
    typePassage();
    press('Enter');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(currentPassage()).not.toBe(first);
  });

  it('the Flow end screen offers the same choice, ignoring keys still in flight', () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(1000000);
    render(<App />);
    startFlow();
    const first = currentPassage();
    typePassage();
    fireEvent.click(screen.getByRole('button', { name: 'End run' }));
    expect(screen.getByRole('button', { name: /New passage/ })).toBeInTheDocument();
    press('r');
    expect(screen.queryByRole('group', { name: /Type this passage/ })).not.toBeInTheDocument();
    clock.mockReturnValue(1000000 + REPEAT_ARM_MS);
    press('r');
    expect(currentPassage()).toBe(first);
    clock.mockRestore();
  });

  it('shows no passage tag or clock hint', () => {
    const { container } = render(<App />);
    startGame();
    expect(container.querySelector('.passage .chip')).toBeNull();
    expect(screen.queryByText(/clock starts with your first key/i)).not.toBeInTheDocument();
    typePassage();
    expect(screen.getByRole('dialog', { name: /Riddle time/ })).not.toHaveTextContent(/Round riddle ·/);
  });

  it('has no progress bar under the passage', () => {
    const { container } = render(<App />);
    startGame();
    expect(container.querySelector('.passage__bar')).toBeNull();
  });

  it('warns when Caps Lock is on and shows capitals on the keys', () => {
    render(<App />);
    startGame();
    act(() => { fireEvent.keyDown(window, { key: 'CapsLock', modifierCapsLock: true }); });
    expect(screen.getByText('Caps Lock is on')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Key Q' })).toHaveTextContent('Q');
    act(() => { fireEvent.keyDown(window, { key: 'CapsLock', modifierCapsLock: false }); });
    expect(screen.queryByText('Caps Lock is on')).not.toBeInTheDocument();
  });

  it('the on-screen Caps key stays on until pressed again', () => {
    render(<App />);
    startGame();
    const caps = screen.getByRole('button', { name: 'Caps Lock' });
    const q = screen.getByRole('button', { name: 'Key Q' });
    fireEvent.pointerDown(caps);
    fireEvent.pointerDown(q);
    expect(caps).toHaveAttribute('aria-pressed', 'true');
    expect(q).toHaveTextContent('Q');
    fireEvent.pointerDown(caps);
    expect(q).toHaveTextContent('q');
  });

  it('switches between light and dark and remembers it', () => {
    render(<App />);
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem('keyquest_theme')).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('quits back to the menu', () => {
    render(<App />);
    startGame();
    fireEvent.click(screen.getByRole('button', { name: /Quit/ }));
    expect(screen.getByRole('button', { name: /Start game/ })).toBeInTheDocument();
  });
});
