import React, { useRef, useState } from 'react';
import Modal from './Modal';
import Button from './Button';
import Icon from './Icon';
import { getTopScores, exportData, importData } from '../utils/leaderboard';
import { downloadBlob } from '../utils/share';
import { TEXTS, GAME_CONFIG } from '../constants/texts';

const formatDate = (iso) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const ScoreBoardModal = ({ open, onClose, notify }) => {
  const [scores, setScores] = useState(() => getTopScores(GAME_CONFIG.LEADERBOARD_LIMIT).data);
  const fileRef = useRef(null);

  // Reload the list every time the modal opens
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setScores(getTopScores(GAME_CONFIG.LEADERBOARD_LIMIT).data);
  }

  const handleExport = () => {
    downloadBlob(new Blob([exportData()], { type: 'application/json' }), 'keyquest-scores.json');
    notify('Scores exported.');
  };

  const handleImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const result = importData(await file.text());
    if (result.success) {
      setScores(getTopScores(GAME_CONFIG.LEADERBOARD_LIMIT).data);
      notify(result.added ? `Imported ${result.added} score${result.added === 1 ? '' : 's'}.` : 'Nothing new to import.');
    } else {
      notify(result.error);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow={TEXTS.BOARD_EYEBROW}
      title={TEXTS.BOARD_TITLE}
      footer={(
        <>
          <Button variant="secondary" size="sm" icon="download" onClick={handleExport}>{TEXTS.EXPORT_BUTTON}</Button>
          <Button variant="secondary" size="sm" icon="upload" onClick={() => fileRef.current?.click()}>{TEXTS.IMPORT_BUTTON}</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={handleImport} aria-label="Import scores file" />
        </>
      )}
    >
      {scores.length > 0 ? (
        <ol className="rows">
          {scores.map((entry, index) => (
            <li className={`row${index === 0 ? ' row--top' : ''}`} key={entry.id}>
              <span className="row__n">{index + 1}</span>
              <span className="row__who">
                <span className="row__name">{entry.name || TEXTS.ANONYMOUS}</span>
                <span className="row__meta">
                  {formatDate(entry.time)}
                  {entry.wpm ? ` · ${entry.wpm} WPM` : ''}
                  {entry.accuracy ? ` · ${entry.accuracy}%` : ''}
                  {entry.mode === 'daily' && <span className="chip chip--tiny"><Icon name="calendar" size={11} /> Daily</span>}
                </span>
              </span>
              <span className="row__s">{entry.score.toLocaleString()}</span>
            </li>
          ))}
        </ol>
      ) : (
        <div className="empty">
          <div className="empty__ico"><Icon name="trophy" size={26} /></div>
          <h3>{TEXTS.NO_SCORES_TITLE}</h3>
          <p className="sub">{TEXTS.NO_SCORES_MESSAGE}</p>
        </div>
      )}
      <p className="note">{TEXTS.BOARD_LOCAL_NOTE}</p>
    </Modal>
  );
};

export default ScoreBoardModal;
