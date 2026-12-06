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
  LEDE: 'The words you type are clues. Clear four words, crack the riddle they point to, and keep the clock alive.',
  MODE_LABEL: 'Mode',
  MODE_CLASSIC: 'Classic',
  MODE_DAILY: 'Daily',
  RUN_LENGTH_LABEL: 'Run length',
  CUSTOM_TIME_LABEL: 'Custom',
  CUSTOM_TIME_PLACEHOLDER: '90',
  SECONDS_LABEL: 'seconds',
  START_GAME_BUTTON: 'Start game',
  START_DAILY_BUTTON: "Play today's challenge",
  DAILY_BLURB: 'One shared challenge per day. Same riddles for everyone, 60 seconds on the clock.',
  DAILY_DONE: 'Played today',
  HOW_TO_BUTTON: 'How to play',
  STEP_1_TITLE: 'Type the words',
  STEP_1_BODY: 'Use your keyboard or tap the keys. Each word is a clue.',
  STEP_2_TITLE: 'Crack the riddle',
  STEP_2_BODY: 'Four clues point to one answer. Pick it for points and bonus time.',
  STEP_3_TITLE: 'Chain your combo',
  STEP_3_BODY: 'Flawless words build a multiplier. A wrong key resets it.',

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

  // Play screen
  CHARACTERS_LABEL: 'characters',
  UP_NEXT_LABEL: 'Up next',
  ROUND_LABEL: 'Round',
  WORD_LABEL: 'Word',
  DELETE_KEY: 'DEL',
  CLUE_HINT: 'These words are clues. Remember them.',
  COMBO_LABEL: 'Combo',

  // Pause
  PAUSED_EYEBROW: 'Run paused',
  PAUSED_TITLE: 'Take a breath',
  PAUSED_BODY: 'The clock is stopped. Nothing moves until you resume.',
  RESUME_BUTTON: 'Resume',

  // End screen
  RUN_COMPLETE: 'Run complete',
  DAILY_COMPLETE: 'Daily challenge',
  OVER_TIME_UP: "Time's up",
  OVER_OUT_OF_LIVES: 'Out of lives',
  OVER_ALL_CLEAR: 'Every riddle cleared',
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
  RIDDLE_CLUES: 'Your clues',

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
  INITIAL_TIME: 30,
  BONUS_TIME: 10,
  MAX_TIME: 60,
  MIN_CUSTOM_TIME: 10,
  MAX_CUSTOM_TIME: 600,
  TIME_PRESETS: [30, 45, 60],
  DAILY_DURATION: 60,
  WORDS_PER_ROUND: 4,
  POINTS_PER_WORD: 5,
  POINTS_PER_RIDDLE: 20,
  POINTS_QUICK_RIDDLE: 10,
  QUICK_RIDDLE_MS: 6000,
  POINTS_PENALTY_WRONG_KEY: 3,
  STARTING_LIVES: 2,
  COMBO_STEP: 2,
  COMBO_MAX_BONUS: 3,
  MAX_PLAYER_NAME_LENGTH: 20,
  LEADERBOARD_LIMIT: 10
};
