export const LINKS = {
  AUTHOR_NAME: 'Muhit',
  AUTHOR_URL: 'https://github.com/muhit-1',
  REPO_URL: 'https://github.com/muhit-1/KeyQuest',
  SITE_URL: 'https://muhit-1.github.io/KeyQuest'
};

export const TEXTS = {
  // Branding
  APP_TITLE: 'KeyQuest',
  MARK_A: 'Key',
  MARK_B: 'Quest',

  // Start screen
  EYEBROW: 'Typing · Riddles · Daily challenge',
  HERO_LINE_1: 'Type fast.',
  HERO_LINE_2: 'Think faster.',
  LEDE: 'Read a line, a dialogue or a story and type it word for word.',
  MODE_LABEL: 'Mode',
  MODE_QUEST: 'Quest',
  MODE_FLOW: 'Flow',
  MODE_DAILY: 'Daily',
  NOTE_QUEST: 'Quest: a riddle after each passage.',
  NOTE_FLOW: 'Flow: longer fun passages, no riddles.',
  NOTE_DAILY: 'Daily: Quest rules, the same passages for everyone.',
  RUN_LENGTH_LABEL: 'Run length',
  START_GAME_BUTTON: 'Start game',
  START_DAILY_BUTTON: 'Play daily',
  DAILY_LABEL: 'Daily challenge',
  DAILY_FRESH: 'One scored try today',
  DAILY_USED: 'Replays are practice',
  PRACTICE_BUTTON: 'Practice daily',
  DAILY_DONE: 'Played today',
  HOW_TO_BUTTON: 'How to play',
  STEP_1_TITLE: 'Type the words',
  STEP_1_BODY: 'Each round is a passage. Type it exactly, with your keyboard or by tapping.',
  STEP_2_TITLE: 'Pick your style',
  STEP_2_BODY: 'Quest asks a riddle after each passage. Flow lets you repeat it or move on.',
  STEP_3_TITLE: 'Chain your combo',
  STEP_3_BODY: 'Flawless words build a multiplier. One wrong key resets it.',
  STEP_4_TITLE: 'Take it to the top',
  STEP_4_BODY: 'Beat your best, save your score and come back for the daily challenge.',

  // Rail
  SCORE_LABEL: 'Score',
  BEST_LABEL: 'Best',
  TIME_LABEL: 'Time',
  LIVES_LABEL: 'Lives',
  SCORES_BUTTON: 'Scores',
  RESTART_BUTTON: 'Restart',
  QUIT_BUTTON: 'Quit',
  PAUSE_BUTTON: 'Pause',
  MUTE_BUTTON: 'Mute sound',
  UNMUTE_BUTTON: 'Unmute sound',
  LIGHT_BUTTON: 'Switch to light theme',
  DARK_BUTTON: 'Switch to dark theme',

  // Play screen
  CAPS_WARNING: 'Caps Lock is on',
  COMBO_LABEL: 'Combo',
  WPM_LABEL: 'WPM',
  ACCURACY_LABEL: 'accuracy',

  // Flow
  FLOW_EYEBROW: 'Flow',
  REPORT_TITLE: 'Passage clear',
  REPORT_SLIPS: 'Slips',
  REPORT_CLEAN: 'No slips. A perfect passage.',
  REPORT_VS: 'vs usual',
  REPEAT_PASSAGE: 'Repeat passage',
  NEW_PASSAGE: 'New passage',

  // Pause
  PAUSED_EYEBROW: 'Run paused',
  PAUSED_TITLE: 'Take a breath',
  PAUSED_BODY: 'The clock is stopped. Nothing moves until you resume.',
  PAUSED_DAILY_BODY: "This is today's one scored try. Ending it now keeps the score you have.",
  END_RUN_BUTTON: 'End run',
  RESUME_BUTTON: 'Resume',

  // End screen
  RUN_COMPLETE: 'Run complete',
  DAILY_COMPLETE: 'Daily challenge',
  OVER_TIME_UP: "Time's up",
  OVER_OUT_OF_LIVES: 'Out of lives',
  OVER_ALL_CLEAR: 'Every passage cleared',
  OVER_LEFT: 'Run ended',
  PRACTICE_NOTE: "Practice run: today's score was already set.",
  NEW_HIGH_SCORE: 'New personal best',
  NEW_BEST_WPM: 'Fastest run yet',
  PLAY_AGAIN_BUTTON: 'Play again',
  BACK_TO_MENU_BUTTON: 'Menu',
  SAVE_SCORE_BUTTON: 'Save score',
  SAVED_BUTTON: 'Saved',
  SHARE_BUTTON: 'Share',
  CARD_BUTTON: 'Download card',

  // Riddle
  RIDDLE_EYEBROW: 'Round riddle',
  RIDDLE_TITLE: 'Riddle time',
  RIDDLE_PAUSED: 'Clock paused',
  RIDDLE_CORRECT: 'Correct',
  RIDDLE_WRONG: 'Not quite',
  RIDDLE_CONTINUE: 'Continue',
  RIDDLE_RESULTS: 'See results',
  PEEK_BUTTON: 'Peek at the passage',
  PEEK_HIDE_BUTTON: 'Hide the passage',
  PEEK_NOTE: 'Peeking halves the points and skips the quick bonus.',
  PERFECT_LABEL: 'Perfect passage',

  // Leaderboard
  BOARD_EYEBROW: 'Hall of fame',
  BOARD_TITLE: 'Top scores',
  NO_SCORES_TITLE: 'No runs recorded',
  NO_SCORES_MESSAGE: 'Finish a game and save your score to see it here.',
  BOARD_LOCAL_NOTE: 'Scores live in this browser. Export them to move to another device.',
  EXPORT_BUTTON: 'Export',
  IMPORT_BUTTON: 'Import',
  ANONYMOUS: 'Anonymous',

  // Save score
  SAVE_EYEBROW: 'Leaderboard',
  SAVE_SCORE_TITLE: 'Save your run',
  SAVE_SUB: 'Name this run to put it on the board.',
  ENTER_NAME_PLACEHOLDER: 'Your name',
  SAVE_BUTTON: 'Save',
  SKIP_BUTTON: 'Skip',

  // Footer
  FOOT_PREFIX: 'KeyQuest, built by',
  FOOT_AUTHOR: LINKS.AUTHOR_NAME
};

export const GAME_CONFIG = {
  INITIAL_TIME: 60,
  TIME_PRESETS: [60, 120, 300],
  DAILY_DURATION: 120,
  POINTS_PER_WORD: 2,
  POINTS_PERFECT_PASSAGE: 15,
  POINTS_PER_RIDDLE: 30,
  POINTS_PEEKED_RIDDLE: 15,
  POINTS_QUICK_RIDDLE: 10,
  QUICK_RIDDLE_MS: 8000,
  POINTS_PENALTY_WRONG_KEY: 2,
  STARTING_LIVES: 2,
  COMBO_STEP: 5,
  COMBO_MAX_BONUS: 3,
  MAX_PLAYER_NAME_LENGTH: 20,
  LEADERBOARD_LIMIT: 10
};
