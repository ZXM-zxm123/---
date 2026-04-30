import { Grid } from './grid';
import { GameLogic } from './gameLogic';
import { 
  Gem, 
  Position, 
  GameState, 
  GameMode, 
  Level, 
  Combo, 
  Match,
  SpecialGemType,
  LEVELS_CONFIG,
  GAME_CONFIG,
  ThemeType,
  THEMES,
  Theme
} from './types';
import { isAdjacent, delay, positionsEqual } from './utils';

const STORAGE_KEY = 'gem_puzzle_save_data';

export interface GameEventCallbacks {
  onStateChange?: (state: GameState) => void;
  onScoreUpdate?: (score: number) => void;
  onComboUpdate?: (combo: Combo) => void;
  onTimerUpdate?: (timeLeft: number) => void;
  onMovesUpdate?: (movesLeft: number) => void;
  onLevelUpdate?: (level: Level) => void;
  onGemSwap?: (pos1: Position, pos2: Position) => void;
  onGemsMatched?: (matches: Match[]) => void;
  onGemsRemoved?: (gems: Gem[]) => void;
  onGemsFell?: (gems: Gem[]) => void;
  onNewGemsCreated?: (gems: Gem[]) => void;
  onGameOver?: (won: boolean, score: number) => void;
  onSpecialGemCreated?: (gem: Gem) => void;
  onThemeChange?: (theme: Theme) => void;
  onRefreshUsed?: (remaining: number) => void;
}

export class GameEngine {
  private grid: Grid;
  private gameLogic: GameLogic;
  
  private state: GameState = GameState.MENU;
  private mode: GameMode = GameMode.MOVES_LIMIT;
  private score: number = 0;
  private combo: Combo = { count: 0, multiplier: 1, lastMatchTime: 0 };
  private timeLeft: number = GAME_CONFIG.timeLimitSeconds;
  private movesLeft: number = GAME_CONFIG.movesLimit;
  private currentLevel: Level | null = null;
  private selectedGem: Gem | null = null;
  private refreshCount: number = GAME_CONFIG.refreshCount;
  private selectedTheme: ThemeType = ThemeType.LIGHT;
  private timerInterval: number | null = null;
  private isProcessing: boolean = false;
  
  private callbacks: GameEventCallbacks = {};
  
  constructor() {
    this.grid = new Grid();
    this.gameLogic = new GameLogic(this.grid);
    this.loadSavedData();
  }
  
  setCallbacks(callbacks: GameEventCallbacks): void {
    this.callbacks = callbacks;
  }
  
  private setState(state: GameState): void {
    this.state = state;
    this.callbacks.onStateChange?.(state);
  }
  
  getState(): GameState {
    return this.state;
  }
  
  getGrid(): Grid {
    return this.grid;
  }
  
  getScore(): number {
    return this.score;
  }
  
  getCombo(): Combo {
    return this.combo;
  }
  
  getTimeLeft(): number {
    return this.timeLeft;
  }
  
  getMovesLeft(): number {
    return this.movesLeft;
  }
  
  getCurrentLevel(): Level | null {
    return this.currentLevel;
  }
  
  getRefreshCount(): number {
    return this.refreshCount;
  }
  
  getSelectedTheme(): ThemeType {
    return this.selectedTheme;
  }
  
  getTheme(): Theme {
    return THEMES.find(t => t.type === this.selectedTheme) || THEMES[0];
  }
  
  setTheme(themeType: ThemeType): void {
    this.selectedTheme = themeType;
    this.callbacks.onThemeChange?.(this.getTheme());
    this.saveData();
  }
  
  getLevels(): Level[] {
    return this.loadOrInitializeLevels();
  }
  
  private loadOrInitializeLevels(): Level[] {
    const saved = this.loadSavedData();
    if (saved && saved.levels) {
      return saved.levels;
    }
    
    return LEVELS_CONFIG.map((config, index) => ({
      ...config,
      unlocked: index === 0,
      completed: false
    }));
  }
  
  startLevel(levelId: number): void {
    const levels = this.getLevels();
    const level = levels.find(l => l.id === levelId);
    
    if (!level || !level.unlocked) {
      return;
    }
    
    this.currentLevel = { ...level };
    this.mode = level.timeLimit ? GameMode.TIME_LIMIT : GameMode.MOVES_LIMIT;
    this.score = 0;
    this.combo = { count: 0, multiplier: 1, lastMatchTime: 0 };
    this.refreshCount = GAME_CONFIG.refreshCount;
    
    if (this.mode === GameMode.TIME_LIMIT) {
      this.timeLeft = level.timeLimit || GAME_CONFIG.timeLimitSeconds;
    } else {
      this.movesLeft = level.movesLimit || GAME_CONFIG.movesLimit;
    }
    
    this.grid.clear();
    this.grid.fillGrid(true);
    
    while (!this.gameLogic.hasPossibleMoves()) {
      this.grid.clear();
      this.grid.fillGrid(true);
    }
    
    this.callbacks.onScoreUpdate?.(this.score);
    this.callbacks.onMovesUpdate?.(this.movesLeft);
    this.callbacks.onTimerUpdate?.(this.timeLeft);
    this.callbacks.onLevelUpdate?.(this.currentLevel);
    this.callbacks.onRefreshUsed?.(this.refreshCount);
    
    this.setState(GameState.PLAYING);
    
    if (this.mode === GameMode.TIME_LIMIT) {
      this.startTimer();
    }
  }
  
  startTimedMode(): void {
    this.mode = GameMode.TIME_LIMIT;
    this.currentLevel = null;
    this.score = 0;
    this.combo = { count: 0, multiplier: 1, lastMatchTime: 0 };
    this.timeLeft = GAME_CONFIG.timeLimitSeconds;
    this.refreshCount = GAME_CONFIG.refreshCount;
    
    this.grid.clear();
    this.grid.fillGrid(true);
    
    while (!this.gameLogic.hasPossibleMoves()) {
      this.grid.clear();
      this.grid.fillGrid(true);
    }
    
    this.callbacks.onScoreUpdate?.(this.score);
    this.callbacks.onTimerUpdate?.(this.timeLeft);
    this.callbacks.onRefreshUsed?.(this.refreshCount);
    
    this.setState(GameState.PLAYING);
    this.startTimer();
  }
  
  private startTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }
    
    this.timerInterval = window.setInterval(() => {
      if (this.state === GameState.PLAYING) {
        this.timeLeft--;
        this.callbacks.onTimerUpdate?.(this.timeLeft);
        
        if (this.timeLeft <= 0) {
          this.endGame(false);
        }
      }
    }, 1000);
  }
  
  private stopTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }
  
  async selectGem(pos: Position): Promise<Gem | null> {
    if (this.state !== GameState.PLAYING || this.isProcessing) {
      return null;
    }
    
    const gem = this.grid.getGem(pos);
    if (!gem) {
      return null;
    }
    
    if (!this.selectedGem) {
      this.selectedGem = gem;
      return gem;
    }
    
    if (positionsEqual(this.selectedGem.position, pos)) {
      this.selectedGem = null;
      return null;
    }
    
    if (isAdjacent(this.selectedGem.position, pos)) {
      const firstPos = { ...this.selectedGem.position };
      this.selectedGem = null;
      
      const result = await this.trySwap(firstPos, pos);
      return result ? gem : null;
    }
    
    this.selectedGem = gem;
    return gem;
  }
  
  getSelectedGem(): Gem | null {
    return this.selectedGem;
  }
  
  private async trySwap(pos1: Position, pos2: Position): Promise<boolean> {
    if (this.isProcessing) {
      return false;
    }
    
    this.isProcessing = true;
    
    const gem1 = this.grid.getGem(pos1);
    const gem2 = this.grid.getGem(pos2);
    
    if (!gem1 || !gem2) {
      this.isProcessing = false;
      return false;
    }
    
    this.grid.swapGems(pos1, pos2);
    this.callbacks.onGemSwap?.(pos1, pos2);
    
    await delay(GAME_CONFIG.animationDuration);
    
    const matches = this.gameLogic.findAllMatches();
    
    if (matches.length === 0) {
      this.grid.swapGems(pos1, pos2);
      this.callbacks.onGemSwap?.(pos2, pos1);
      await delay(GAME_CONFIG.animationDuration);
      this.isProcessing = false;
      return false;
    }
    
    if (this.mode === GameMode.MOVES_LIMIT) {
      this.movesLeft--;
      this.callbacks.onMovesUpdate?.(this.movesLeft);
    }
    
    await this.processMatchesChain();
    
    while (!this.gameLogic.hasPossibleMoves()) {
      this.refreshBoard(false);
      await delay(GAME_CONFIG.animationDuration);
    }
    
    this.isProcessing = false;
    
    if (this.mode === GameMode.MOVES_LIMIT && this.movesLeft <= 0) {
      const won = this.currentLevel ? this.score >= this.currentLevel.targetScore : false;
      this.endGame(won);
    }
    
    return true;
  }
  
  private async processMatchesChain(): Promise<void> {
    let hasMatches = true;
    let chainCount = 0;
    
    while (hasMatches) {
      const matches = this.gameLogic.findAllMatches();
      
      if (matches.length === 0) {
        hasMatches = false;
        break;
      }
      
      chainCount++;
      
      const now = Date.now();
      if (now - this.combo.lastMatchTime < GAME_CONFIG.comboTimeout || this.combo.count === 0) {
        this.combo.count++;
        this.combo.multiplier = Math.pow(GAME_CONFIG.comboMultiplierBase, this.combo.count - 1);
      } else {
        this.combo.count = 1;
        this.combo.multiplier = 1;
      }
      this.combo.lastMatchTime = now;
      this.callbacks.onComboUpdate?.({ ...this.combo });
      
      for (const match of matches) {
        if (match.isSpecial && match.specialType && match.specialType !== SpecialGemType.NONE) {
          const middleIndex = Math.floor(match.gems.length / 2);
          const specialGem = match.gems[middleIndex];
          if (specialGem.special === SpecialGemType.NONE) {
            specialGem.special = match.specialType;
            this.callbacks.onSpecialGemCreated?.(specialGem);
          }
        }
      }
      
      this.callbacks.onGemsMatched?.(matches);
      
      const gemsToRemove = this.gameLogic.getGemsToRemove(matches);
      this.callbacks.onGemsRemoved?.(gemsToRemove);
      
      const scoreGain = this.gameLogic.calculateScore(matches, this.combo.multiplier);
      this.score += scoreGain;
      this.callbacks.onScoreUpdate?.(this.score);
      
      await delay(GAME_CONFIG.animationDuration);
      
      this.gameLogic.removeGems(gemsToRemove);
      
      const { fellGems, emptyPositions } = this.gameLogic.applyGravity();
      
      if (fellGems.length > 0) {
        this.callbacks.onGemsFell?.(fellGems);
        await delay(GAME_CONFIG.animationDuration);
      }
      
      const newGems = this.gameLogic.fillEmptyPositions(emptyPositions);
      
      if (newGems.length > 0) {
        this.callbacks.onNewGemsCreated?.(newGems);
        await delay(GAME_CONFIG.animationDuration);
      }
      
      for (const gem of fellGems) {
        gem.isFalling = false;
      }
      for (const gem of newGems) {
        gem.isFalling = false;
      }
    }
    
    if (chainCount === 0) {
      this.combo = { count: 0, multiplier: 1, lastMatchTime: 0 };
      this.callbacks.onComboUpdate?.({ ...this.combo });
    }
  }
  
  refreshBoard(costMove: boolean = true): void {
    if (this.refreshCount <= 0 && costMove) {
      return;
    }
    
    if (costMove) {
      this.refreshCount--;
      this.callbacks.onRefreshUsed?.(this.refreshCount);
    }
    
    this.grid.clear();
    this.grid.fillGrid(true);
    
    while (!this.gameLogic.hasPossibleMoves()) {
      this.grid.clear();
      this.grid.fillGrid(true);
    }
    
    this.combo = { count: 0, multiplier: 1, lastMatchTime: 0 };
    this.callbacks.onComboUpdate?.({ ...this.combo });
  }
  
  pauseGame(): void {
    if (this.state === GameState.PLAYING) {
      this.setState(GameState.PAUSED);
      if (this.mode === GameMode.TIME_LIMIT) {
        this.stopTimer();
      }
    }
  }
  
  resumeGame(): void {
    if (this.state === GameState.PAUSED) {
      this.setState(GameState.PLAYING);
      if (this.mode === GameMode.TIME_LIMIT) {
        this.startTimer();
      }
    }
  }
  
  private endGame(won: boolean): void {
    this.stopTimer();
    this.setState(won ? GameState.LEVEL_COMPLETE : GameState.GAME_OVER);
    
    if (won && this.currentLevel) {
      this.completeLevel(this.currentLevel.id);
    }
    
    this.updateHighScore();
    
    this.callbacks.onGameOver?.(won, this.score);
  }
  
  private completeLevel(levelId: number): void {
    const levels = this.getLevels();
    const currentIndex = levels.findIndex(l => l.id === levelId);
    
    if (currentIndex >= 0) {
      levels[currentIndex].completed = true;
      
      if (currentIndex + 1 < levels.length) {
        levels[currentIndex + 1].unlocked = true;
      }
      
      this.saveData();
    }
  }
  
  private updateHighScore(): void {
    const saved = this.loadSavedData();
    if (this.score > (saved?.highScore || 0)) {
      this.saveData();
    }
  }
  
  goToMenu(): void {
    this.stopTimer();
    this.selectedGem = null;
    this.setState(GameState.MENU);
  }
  
  goToLevelSelect(): void {
    this.setState(GameState.LEVEL_SELECT);
  }
  
  goToSettings(): void {
    this.setState(GameState.SETTINGS);
  }
  
  private saveData(): void {
    const data = {
      highScore: Math.max(this.score, this.loadSavedData()?.highScore || 0),
      currentLevel: this.currentLevel?.id || 1,
      levels: this.getLevels(),
      selectedTheme: this.selectedTheme,
      totalScore: (this.loadSavedData()?.totalScore || 0) + this.score
    };
    
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save game data:', e);
    }
  }
  
  private loadSavedData(): {
    highScore: number;
    currentLevel: number;
    levels: Level[];
    selectedTheme: ThemeType;
    totalScore: number;
  } | null {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed.selectedTheme) {
          this.selectedTheme = parsed.selectedTheme;
        }
        return parsed;
      }
    } catch (e) {
      console.error('Failed to load game data:', e);
    }
    return null;
  }
  
  getHighScore(): number {
    return this.loadSavedData()?.highScore || 0;
  }
  
  destroy(): void {
    this.stopTimer();
  }
}
