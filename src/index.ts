import './styles.css';
import { GameEngine, GameEventCallbacks } from './gameEngine';
import { Gem, Position, GameState, GameMode, Level, Combo, Match, SpecialGemType, ThemeType, THEMES } from './types';
import { positionsEqual } from './utils';

class GameUI {
  private engine: GameEngine;
  private elements: { [key: string]: HTMLElement } = {};
  private gemElements: Map<string, HTMLElement> = new Map();
  private currentLevelId: number | null = null;
  private lastGameMode: 'timed' | 'level' | null = null;

  constructor() {
    this.engine = new GameEngine();
    this.initElements();
    this.initEventListeners();
    this.initCallbacks();
    this.applyTheme();
    this.updateHighScoreDisplay();
  }

  private initElements(): void {
    const elementIds = [
      'menu-screen',
      'level-select-screen',
      'settings-screen',
      'game-screen',
      'pause-screen',
      'game-over-screen',
      'level-complete-screen',
      'menu-high-score',
      'settings-high-score',
      'current-score',
      'mode-label',
      'mode-value',
      'combo-value',
      'target-display',
      'target-score',
      'refresh-count',
      'game-grid',
      'level-grid',
      'theme-options',
      'game-over-title',
      'final-score',
      'level-score',
      'btn-timed-mode',
      'btn-level-mode',
      'btn-settings',
      'btn-back-from-levels',
      'btn-back-from-settings',
      'btn-pause',
      'btn-refresh',
      'btn-resume',
      'btn-quit',
      'btn-retry',
      'btn-menu',
      'btn-next-level',
      'btn-levels-menu'
    ];

    for (const id of elementIds) {
      const element = document.getElementById(id);
      if (element) {
        this.elements[id] = element;
      }
    }
  }

  private initEventListeners(): void {
    this.elements['btn-timed-mode']?.addEventListener('click', () => this.startTimedMode());
    this.elements['btn-level-mode']?.addEventListener('click', () => this.goToLevelSelect());
    this.elements['btn-settings']?.addEventListener('click', () => this.goToSettings());
    
    this.elements['btn-back-from-levels']?.addEventListener('click', () => this.goToMenu());
    this.elements['btn-back-from-settings']?.addEventListener('click', () => this.goToMenu());
    
    this.elements['btn-pause']?.addEventListener('click', () => this.pauseGame());
    this.elements['btn-refresh']?.addEventListener('click', () => this.refreshBoard());
    
    this.elements['btn-resume']?.addEventListener('click', () => this.resumeGame());
    this.elements['btn-quit']?.addEventListener('click', () => this.goToMenu());
    
    this.elements['btn-retry']?.addEventListener('click', () => this.retryGame());
    this.elements['btn-menu']?.addEventListener('click', () => this.goToMenu());
    
    this.elements['btn-next-level']?.addEventListener('click', () => this.nextLevel());
    this.elements['btn-levels-menu']?.addEventListener('click', () => this.goToLevelSelect());
  }

  private initCallbacks(): void {
    const callbacks: GameEventCallbacks = {
      onStateChange: (state) => this.handleStateChange(state),
      onScoreUpdate: (score) => this.updateScore(score),
      onComboUpdate: (combo) => this.updateCombo(combo),
      onTimerUpdate: (timeLeft) => this.updateTimer(timeLeft),
      onMovesUpdate: (movesLeft) => this.updateMoves(movesLeft),
      onLevelUpdate: (level) => this.updateLevelDisplay(level),
      onGemSwap: (pos1, pos2) => this.handleGemSwap(pos1, pos2),
      onGemsMatched: (matches) => this.handleGemsMatched(matches),
      onGemsRemoved: (gems) => this.handleGemsRemoved(gems),
      onGemsFell: (gems) => this.handleGemsFell(gems),
      onNewGemsCreated: (gems) => this.handleNewGemsCreated(gems),
      onGameOver: (won, score) => this.handleGameOver(won, score),
      onSpecialGemCreated: (gem) => this.handleSpecialGemCreated(gem),
      onThemeChange: (theme) => this.applyTheme(),
      onRefreshUsed: (remaining) => this.updateRefreshCount(remaining)
    };

    this.engine.setCallbacks(callbacks);
  }

  private applyTheme(): void {
    const theme = this.engine.getTheme();
    document.body.className = '';
    
    if (theme.type === ThemeType.DARK) {
      document.body.classList.add('theme-dark');
    } else if (theme.type === ThemeType.GEM_BLUE) {
      document.body.classList.add('theme-gem-blue');
    }
  }

  private updateHighScoreDisplay(): void {
    const highScore = this.engine.getHighScore();
    if (this.elements['menu-high-score']) {
      this.elements['menu-high-score'].textContent = highScore.toString();
    }
    if (this.elements['settings-high-score']) {
      this.elements['settings-high-score'].textContent = highScore.toString();
    }
  }

  private showScreen(screenId: string): void {
    const screens = ['menu-screen', 'level-select-screen', 'settings-screen', 
                     'game-screen', 'pause-screen', 'game-over-screen', 'level-complete-screen'];
    
    for (const screen of screens) {
      if (this.elements[screen]) {
        if (screen === screenId) {
          this.elements[screen].classList.remove('hidden');
        } else {
          this.elements[screen].classList.add('hidden');
        }
      }
    }
  }

  private handleStateChange(state: GameState): void {
    switch (state) {
      case GameState.MENU:
        this.showScreen('menu-screen');
        this.updateHighScoreDisplay();
        break;
      case GameState.LEVEL_SELECT:
        this.renderLevelSelect();
        this.showScreen('level-select-screen');
        break;
      case GameState.SETTINGS:
        this.renderThemeOptions();
        this.showScreen('settings-screen');
        break;
      case GameState.PLAYING:
        this.renderGameGrid();
        this.showScreen('game-screen');
        break;
      case GameState.PAUSED:
        this.showScreen('pause-screen');
        break;
      case GameState.GAME_OVER:
        this.showScreen('game-over-screen');
        break;
      case GameState.LEVEL_COMPLETE:
        this.showScreen('level-complete-screen');
        break;
    }
  }

  private startTimedMode(): void {
    this.lastGameMode = 'timed';
    this.currentLevelId = null;
    this.engine.startTimedMode();
  }

  private goToLevelSelect(): void {
    this.engine.goToLevelSelect();
  }

  private goToSettings(): void {
    this.engine.goToSettings();
  }

  private goToMenu(): void {
    this.engine.goToMenu();
  }

  private pauseGame(): void {
    this.engine.pauseGame();
  }

  private resumeGame(): void {
    this.engine.resumeGame();
  }

  private refreshBoard(): void {
    this.engine.refreshBoard();
    this.renderGameGrid();
  }

  private retryGame(): void {
    if (this.lastGameMode === 'timed') {
      this.startTimedMode();
    } else if (this.lastGameMode === 'level' && this.currentLevelId) {
      this.startLevel(this.currentLevelId);
    }
  }

  private nextLevel(): void {
    const levels = this.engine.getLevels();
    const currentIndex = levels.findIndex(l => l.id === this.currentLevelId);
    
    if (currentIndex >= 0 && currentIndex + 1 < levels.length) {
      this.startLevel(levels[currentIndex + 1].id);
    } else {
      this.goToLevelSelect();
    }
  }

  private startLevel(levelId: number): void {
    this.lastGameMode = 'level';
    this.currentLevelId = levelId;
    this.engine.startLevel(levelId);
  }

  private renderLevelSelect(): void {
    const grid = this.elements['level-grid'];
    if (!grid) return;

    grid.innerHTML = '';
    const levels = this.engine.getLevels();

    for (const level of levels) {
      const button = document.createElement('button');
      button.className = 'level-btn';
      if (level.completed) {
        button.classList.add('completed');
      }
      button.disabled = !level.unlocked;

      button.innerHTML = `
        <span class="level-number">${level.id}</span>
        <span class="level-target">${level.targetScore}分</span>
      `;

      if (level.unlocked) {
        button.addEventListener('click', () => this.startLevel(level.id));
      }

      grid.appendChild(button);
    }
  }

  private renderThemeOptions(): void {
    const container = this.elements['theme-options'];
    if (!container) return;

    container.innerHTML = '';
    const currentTheme = this.engine.getSelectedTheme();

    for (const theme of THEMES) {
      const option = document.createElement('div');
      option.className = 'theme-option';
      
      if (theme.type === ThemeType.LIGHT) {
        option.classList.add('theme-light');
      } else if (theme.type === ThemeType.DARK) {
        option.classList.add('theme-dark');
      } else if (theme.type === ThemeType.GEM_BLUE) {
        option.classList.add('theme-gem-blue');
      }

      if (theme.type === currentTheme) {
        option.classList.add('selected');
      }

      option.innerHTML = `
        <div class="theme-preview"></div>
        <div class="theme-name">${theme.name}</div>
      `;

      option.addEventListener('click', () => {
        this.engine.setTheme(theme.type);
        this.renderThemeOptions();
      });

      container.appendChild(option);
    }
  }

  private renderGameGrid(): void {
    const gridContainer = this.elements['game-grid'];
    if (!gridContainer) return;

    this.gemElements.clear();
    gridContainer.innerHTML = '';

    const grid = this.engine.getGrid();
    const selectedGem = this.engine.getSelectedGem();

    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 6; col++) {
        const pos = { row, col };
        const gem = grid.getGem(pos);

        const cell = document.createElement('div');
        cell.className = 'gem-cell';
        cell.dataset.row = row.toString();
        cell.dataset.col = col.toString();

        if (gem) {
          const gemElement = this.createGemElement(gem, selectedGem);
          cell.appendChild(gemElement);
          this.gemElements.set(gem.id, gemElement);
        }

        cell.addEventListener('click', () => this.handleCellClick(pos));
        gridContainer.appendChild(cell);
      }
    }
  }

  private createGemElement(gem: Gem, selectedGem: Gem | null): HTMLElement {
    const element = document.createElement('div');
    element.className = `gem gem-${gem.type}`;
    element.dataset.gemId = gem.id;

    if (gem.special === SpecialGemType.BOMB) {
      element.classList.add('special-bomb');
    } else if (gem.special === SpecialGemType.LIGHTNING) {
      element.classList.add('special-lightning');
    }

    if (selectedGem && positionsEqual(gem.position, selectedGem.position)) {
      element.classList.add('selected');
    }

    return element;
  }

  private async handleCellClick(pos: Position): Promise<void> {
    const gem = await this.engine.selectGem(pos);
    this.updateGemSelection();
  }

  private updateGemSelection(): void {
    const selectedGem = this.engine.getSelectedGem();
    
    this.gemElements.forEach((element, id) => {
      if (selectedGem && id === selectedGem.id) {
        element.classList.add('selected');
      } else {
        element.classList.remove('selected');
      }
    });
  }

  private updateScore(score: number): void {
    if (this.elements['current-score']) {
      this.elements['current-score'].textContent = score.toString();
    }
  }

  private updateCombo(combo: Combo): void {
    const element = this.elements['combo-value'];
    if (element) {
      element.textContent = `x${combo.count > 0 ? combo.count : 1}`;
      
      if (combo.count > 1) {
        element.classList.remove('active');
        void element.offsetWidth;
        element.classList.add('active');
      }
    }
  }

  private updateTimer(timeLeft: number): void {
    if (this.elements['mode-label']) {
      this.elements['mode-label'].textContent = '时间';
    }
    if (this.elements['mode-value']) {
      this.elements['mode-value'].textContent = timeLeft.toString();
      
      if (timeLeft <= 10) {
        this.elements['mode-value'].style.color = '#ff6b6b';
      } else {
        this.elements['mode-value'].style.color = '';
      }
    }
  }

  private updateMoves(movesLeft: number): void {
    if (this.elements['mode-label']) {
      this.elements['mode-label'].textContent = '步数';
    }
    if (this.elements['mode-value']) {
      this.elements['mode-value'].textContent = movesLeft.toString();
      
      if (movesLeft <= 5) {
        this.elements['mode-value'].style.color = '#ff6b6b';
      } else {
        this.elements['mode-value'].style.color = '';
      }
    }
  }

  private updateLevelDisplay(level: Level): void {
    const targetDisplay = this.elements['target-display'];
    const targetScore = this.elements['target-score'];
    
    if (targetDisplay && targetScore) {
      targetScore.textContent = level.targetScore.toString();
      targetDisplay.classList.remove('hidden');
    }
  }

  private updateRefreshCount(remaining: number): void {
    if (this.elements['refresh-count']) {
      this.elements['refresh-count'].textContent = remaining.toString();
    }
  }

  private handleGemSwap(pos1: Position, pos2: Position): void {
    this.renderGameGrid();
  }

  private handleGemsMatched(matches: Match[]): void {
    const allGems = matches.flatMap(m => m.gems);
    for (const gem of allGems) {
      const element = this.gemElements.get(gem.id);
      if (element) {
        element.classList.add('removing');
      }
    }
  }

  private handleGemsRemoved(gems: Gem[]): void {
    for (const gem of gems) {
      const element = this.gemElements.get(gem.id);
      if (element) {
        this.addExplosionEffect(element);
      }
    }
  }

  private addExplosionEffect(element: HTMLElement): void {
    const explosion = document.createElement('div');
    explosion.className = 'explosion';
    element.appendChild(explosion);
  }

  private handleGemsFell(gems: Gem[]): void {
    for (const gem of gems) {
      const element = this.gemElements.get(gem.id);
      if (element) {
        element.classList.add('falling');
      }
    }
  }

  private handleNewGemsCreated(gems: Gem[]): void {
    this.renderGameGrid();
  }

  private handleSpecialGemCreated(gem: Gem): void {
    const element = this.gemElements.get(gem.id);
    if (element) {
      element.classList.remove('special-bomb', 'special-lightning');
      if (gem.special === SpecialGemType.BOMB) {
        element.classList.add('special-bomb');
      } else if (gem.special === SpecialGemType.LIGHTNING) {
        element.classList.add('special-lightning');
      }
    }
  }

  private handleGameOver(won: boolean, score: number): void {
    if (this.elements['game-over-title']) {
      this.elements['game-over-title'].textContent = won ? '恭喜过关!' : '游戏结束';
    }
    if (this.elements['final-score']) {
      this.elements['final-score'].textContent = score.toString();
    }
    if (this.elements['level-score']) {
      this.elements['level-score'].textContent = score.toString();
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new GameUI();
});
