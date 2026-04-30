export enum GemType {
  RED = 'red',
  BLUE = 'blue',
  GREEN = 'green',
  YELLOW = 'yellow',
  PURPLE = 'purple'
}

export enum SpecialGemType {
  NONE = 'none',
  BOMB = 'bomb',
  LIGHTNING = 'lightning'
}

export interface Position {
  row: number;
  col: number;
}

export interface Gem {
  id: string;
  type: GemType;
  special: SpecialGemType;
  position: Position;
  isMatched: boolean;
  isFalling: boolean;
}

export enum GameMode {
  TIME_LIMIT = 'time_limit',
  MOVES_LIMIT = 'moves_limit'
}

export enum ThemeType {
  LIGHT = 'light',
  DARK = 'dark',
  GEM_BLUE = 'gem_blue'
}

export interface Theme {
  type: ThemeType;
  name: string;
  colors: {
    background: string;
    gridBackground: string;
    gridBorder: string;
    text: string;
    textSecondary: string;
    button: string;
    buttonHover: string;
    accent: string;
  };
}

export interface Level {
  id: number;
  name: string;
  targetScore: number;
  movesLimit?: number;
  timeLimit?: number;
  unlocked: boolean;
  completed: boolean;
}

export enum GameState {
  MENU = 'menu',
  PLAYING = 'playing',
  PAUSED = 'paused',
  GAME_OVER = 'game_over',
  LEVEL_COMPLETE = 'level_complete',
  LEVEL_SELECT = 'level_select',
  SETTINGS = 'settings'
}

export interface Match {
  gems: Gem[];
  length: number;
  direction: 'horizontal' | 'vertical';
  isSpecial: boolean;
  specialType?: SpecialGemType;
}

export interface Combo {
  count: number;
  multiplier: number;
  lastMatchTime: number;
}

export interface SavedGameData {
  highScore: number;
  currentLevel: number;
  levels: Level[];
  selectedTheme: ThemeType;
  totalScore: number;
}

export const GRID_SIZE = 6;
export const GEM_TYPES_COUNT = 5;
export const MATCH_MIN_LENGTH = 3;

export const GAME_CONFIG = {
  timeLimitSeconds: 60,
  movesLimit: 30,
  refreshCost: 0,
  refreshCount: 3,
  animationDuration: 300,
  comboTimeout: 2000,
  baseScorePerGem: 10,
  comboMultiplierBase: 1.5
};

export const LEVELS_CONFIG: Omit<Level, 'unlocked' | 'completed'>[] = [
  { id: 1, name: '第一关 - 新手入门', targetScore: 500, movesLimit: 30 },
  { id: 2, name: '第二关 - 小试牛刀', targetScore: 1000, movesLimit: 30 },
  { id: 3, name: '第三关 - 渐入佳境', targetScore: 1800, movesLimit: 30 },
  { id: 4, name: '第四关 - 步步为营', targetScore: 2500, movesLimit: 30 },
  { id: 5, name: '第五关 - 大师挑战', targetScore: 3500, movesLimit: 30 }
];

export const THEMES: Theme[] = [
  {
    type: ThemeType.LIGHT,
    name: '明亮主题',
    colors: {
      background: '#f5f7fa',
      gridBackground: '#ffffff',
      gridBorder: '#e0e6ed',
      text: '#1a202c',
      textSecondary: '#718096',
      button: '#4299e1',
      buttonHover: '#3182ce',
      accent: '#667eea'
    }
  },
  {
    type: ThemeType.DARK,
    name: '暗黑主题',
    colors: {
      background: '#1a202c',
      gridBackground: '#2d3748',
      gridBorder: '#4a5568',
      text: '#f7fafc',
      textSecondary: '#a0aec0',
      button: '#4299e1',
      buttonHover: '#63b3ed',
      accent: '#667eea'
    }
  },
  {
    type: ThemeType.GEM_BLUE,
    name: '宝石蓝主题',
    colors: {
      background: '#0a192f',
      gridBackground: '#112240',
      gridBorder: '#233554',
      text: '#e6f1ff',
      textSecondary: '#8892b0',
      button: '#64ffda',
      buttonHover: '#4fd1c5',
      accent: '#64ffda'
    }
  }
];

export const GEM_COLORS: Record<GemType, { main: string; light: string; dark: string; border: string }> = {
  [GemType.RED]: { main: '#ff6b6b', light: '#ff8a8a', dark: '#e55555', border: '#c92a2a' },
  [GemType.BLUE]: { main: '#4dabf7', light: '#74c0fc', dark: '#339af0', border: '#1971c2' },
  [GemType.GREEN]: { main: '#51cf66', light: '#69db7c', dark: '#40c057', border: '#2f9e44' },
  [GemType.YELLOW]: { main: '#ffd43b', light: '#ffe066', dark: '#fab005', border: '#f59f00' },
  [GemType.PURPLE]: { main: '#be4bdb', light: '#da77f2', dark: '#ae3ec9', border: '#9c36b5' }
};
