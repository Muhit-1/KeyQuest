import React, { useRef, useState } from 'react';
import Modal from './Modal';
import Button from './Button';
import Icon from './Icon';
import { getTopScores, exportData, importData, OLDER } from '../utils/leaderboard';
import {
  CATEGORY_IDS, DAILY, QUEST, FLOW, categoryOf, modeOfCategory, lengthOfCategory, lengthLabel
} from '../game/categories';
import { downloadBlob } from '../utils/share';
import { TEXTS, GAME_CONFIG } from '../constants/texts';

const formatDate = (iso) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const load = (id) => getTopScores(GAME_CONFIG.LEADERBOARD_LIMIT, id).data;

const MODES = [[QUEST, TEXTS.MODE_QUEST], [FLOW, TEXTS.MODE_FLOW], [DAILY, TEXTS.MODE_DAILY]];

const Tabs = ({ label, tabs, current, onChoose }) => (
  <div className="segs segs--board" role="group" aria-label={label}>
    {tabs.map(([id, name]) => (
      <button key={id} type="button" className="seg" aria-pressed={current === id} onClick={() => onChoose(id)}>
        {name}
      </button>
    ))}
  </div>
);

const ScoreBoardModal = ({ open, category = CATEGORY_IDS[0], onClose, notify }) => {
  const [tab, setTab] = useState(category);
  const [scores, setScores] = useState(() => load(category));
  const fileRef = useRef(null);

  // Every time the modal opens, show the run length being played or chosen
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTab(category);
      setScores(load(category));
    }
  }

  const choose = (id) => {
    setTab(id);
    setScores(load(id));
  };
  const modes = open && load(OLDER).length > 0 ? [...MODES, [OLDER, 'Older']] : MODES;
  const group = tab === OLDER ? OLDER : modeOfCategory(tab);
  const timed = group === QUEST || group === FLOW;
  const length = timed ? lengthOfCategory(tab) : GAME_CONFIG.INITIAL_TIME;
  const chooseMode = (mode) => choose(mode === OLDER ? OLDER : categoryOf({ mode, duration: length }));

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
      setScores(load(tab));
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
      <Tabs label={TEXTS.MODE_LABEL} tabs={modes} current={group} onChoose={chooseMode} />
      {timed && (
        <Tabs
          label={TEXTS.RUN_LENGTH_LABEL}
          tabs={GAME_CONFIG.TIME_PRESETS.map((seconds) => [seconds, lengthLabel(seconds)])}
          current={length}
          onChoose={(seconds) => choose(categoryOf({ mode: group, duration: seconds }))}
        />
      )}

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
