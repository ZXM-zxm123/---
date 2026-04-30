import { Gem, Position, GRID_SIZE, SpecialGemType } from './types';
import { createGem, getRandomGemType, positionsEqual } from './utils';

export class Grid {
  private gems: Gem[][];
  
  constructor() {
    this.gems = [];
    this.initializeEmptyGrid();
  }
  
  private initializeEmptyGrid(): void {
    for (let row = 0; row < GRID_SIZE; row++) {
      this.gems[row] = [];
      for (let col = 0; col < GRID_SIZE; col++) {
        this.gems[row][col] = null as unknown as Gem;
      }
    }
  }
  
  getGem(pos: Position): Gem | null {
    if (!this.isValidPosition(pos)) {
      return null;
    }
    return this.gems[pos.row][pos.col];
  }
  
  setGem(pos: Position, gem: Gem | null): void {
    if (!this.isValidPosition(pos)) {
      return;
    }
    this.gems[pos.row][pos.col] = gem;
    if (gem) {
      gem.position = { ...pos };
    }
  }
  
  swapGems(pos1: Position, pos2: Position): boolean {
    const gem1 = this.getGem(pos1);
    const gem2 = this.getGem(pos2);
    
    if (!gem1 || !gem2) {
      return false;
    }
    
    this.setGem(pos1, gem2);
    this.setGem(pos2, gem1);
    
    return true;
  }
  
  isValidPosition(pos: Position): boolean {
    return pos.row >= 0 && pos.row < GRID_SIZE && pos.col >= 0 && pos.col < GRID_SIZE;
  }
  
  fillGrid(avoidInitialMatches: boolean = true): void {
    if (avoidInitialMatches) {
      this.fillGridWithoutInitialMatches();
    } else {
      this.fillGridRandomly();
    }
  }
  
  private fillGridRandomly(): void {
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const pos = { row, col };
        if (!this.getGem(pos)) {
          this.setGem(pos, createGem(pos));
        }
      }
    }
  }
  
  private fillGridWithoutInitialMatches(): void {
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const pos = { row, col };
        let gem = createGem(pos);
        
        while (this.createsMatchAt(pos, gem.type)) {
          gem = createGem(pos);
        }
        
        this.setGem(pos, gem);
      }
    }
  }
  
  private createsMatchAt(pos: Position, type: Gem['type']): boolean {
    if (pos.col >= 2) {
      const left1 = this.getGem({ row: pos.row, col: pos.col - 1 });
      const left2 = this.getGem({ row: pos.row, col: pos.col - 2 });
      if (left1 && left2 && left1.type === type && left2.type === type) {
        return true;
      }
    }
    
    if (pos.row >= 2) {
      const up1 = this.getGem({ row: pos.row - 1, col: pos.col });
      const up2 = this.getGem({ row: pos.row - 2, col: pos.col });
      if (up1 && up2 && up1.type === type && up2.type === type) {
        return true;
      }
    }
    
    return false;
  }
  
  getAllGems(): Gem[] {
    const gems: Gem[] = [];
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const gem = this.getGem({ row, col });
        if (gem) {
          gems.push(gem);
        }
      }
    }
    return gems;
  }
  
  clone(): Grid {
    const newGrid = new Grid();
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const pos = { row, col };
        const gem = this.getGem(pos);
        if (gem) {
          const clonedGem: Gem = {
            ...gem,
            position: { ...gem.position }
          };
          newGrid.setGem(pos, clonedGem);
        }
      }
    }
    return newGrid;
  }
  
  clear(): void {
    this.initializeEmptyGrid();
  }
}
