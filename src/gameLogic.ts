import { Grid } from './grid';
import { Gem, Position, Match, MATCH_MIN_LENGTH, GRID_SIZE, SpecialGemType, GAME_CONFIG } from './types';
import { getSurroundingPositions, getRowPositions, getColumnPositions, positionsEqual, createGem } from './utils';

export class GameLogic {
  private grid: Grid;
  
  constructor(grid: Grid) {
    this.grid = grid;
  }
  
  setGrid(grid: Grid): void {
    this.grid = grid;
  }
  
  findAllMatches(): Match[] {
    const matches: Match[] = [];
    const matchedGems = new Set<string>();
    
    const horizontalMatches = this.findHorizontalMatches();
    const verticalMatches = this.findVerticalMatches();
    
    for (const match of horizontalMatches) {
      matches.push(match);
      for (const gem of match.gems) {
        matchedGems.add(gem.id);
      }
    }
    
    for (const match of verticalMatches) {
      const newGems = match.gems.filter(gem => !matchedGems.has(gem.id));
      if (newGems.length >= MATCH_MIN_LENGTH) {
        matches.push({
          ...match,
          gems: newGems
        });
        for (const gem of newGems) {
          matchedGems.add(gem.id);
        }
      }
    }
    
    return matches;
  }
  
  private findHorizontalMatches(): Match[] {
    const matches: Match[] = [];
    
    for (let row = 0; row < GRID_SIZE; row++) {
      let currentType: Gem['type'] | null = null;
      let currentSpecial: SpecialGemType = SpecialGemType.NONE;
      let currentMatch: Gem[] = [];
      
      for (let col = 0; col < GRID_SIZE; col++) {
        const gem = this.grid.getGem({ row, col });
        
        if (!gem) {
          if (currentMatch.length >= MATCH_MIN_LENGTH) {
            matches.push(this.createMatch(currentMatch, 'horizontal'));
          }
          currentMatch = [];
          currentType = null;
          currentSpecial = SpecialGemType.NONE;
          continue;
        }
        
        if (currentType === null) {
          currentType = gem.type;
          currentSpecial = gem.special;
          currentMatch = [gem];
        } else if (gem.type === currentType) {
          currentMatch.push(gem);
          if (gem.special !== SpecialGemType.NONE) {
            currentSpecial = gem.special;
          }
        } else {
          if (currentMatch.length >= MATCH_MIN_LENGTH) {
            matches.push(this.createMatch(currentMatch, 'horizontal'));
          }
          currentType = gem.type;
          currentSpecial = gem.special;
          currentMatch = [gem];
        }
      }
      
      if (currentMatch.length >= MATCH_MIN_LENGTH) {
        matches.push(this.createMatch(currentMatch, 'horizontal'));
      }
    }
    
    return matches;
  }
  
  private findVerticalMatches(): Match[] {
    const matches: Match[] = [];
    
    for (let col = 0; col < GRID_SIZE; col++) {
      let currentType: Gem['type'] | null = null;
      let currentSpecial: SpecialGemType = SpecialGemType.NONE;
      let currentMatch: Gem[] = [];
      
      for (let row = 0; row < GRID_SIZE; row++) {
        const gem = this.grid.getGem({ row, col });
        
        if (!gem) {
          if (currentMatch.length >= MATCH_MIN_LENGTH) {
            matches.push(this.createMatch(currentMatch, 'vertical'));
          }
          currentMatch = [];
          currentType = null;
          currentSpecial = SpecialGemType.NONE;
          continue;
        }
        
        if (currentType === null) {
          currentType = gem.type;
          currentSpecial = gem.special;
          currentMatch = [gem];
        } else if (gem.type === currentType) {
          currentMatch.push(gem);
          if (gem.special !== SpecialGemType.NONE) {
            currentSpecial = gem.special;
          }
        } else {
          if (currentMatch.length >= MATCH_MIN_LENGTH) {
            matches.push(this.createMatch(currentMatch, 'vertical'));
          }
          currentType = gem.type;
          currentSpecial = gem.special;
          currentMatch = [gem];
        }
      }
      
      if (currentMatch.length >= MATCH_MIN_LENGTH) {
        matches.push(this.createMatch(currentMatch, 'vertical'));
      }
    }
    
    return matches;
  }
  
  private createMatch(gems: Gem[], direction: 'horizontal' | 'vertical'): Match {
    let specialType: SpecialGemType = SpecialGemType.NONE;
    let isSpecial = false;
    
    if (gems.length === 4) {
      specialType = SpecialGemType.BOMB;
      isSpecial = true;
    } else if (gems.length >= 5) {
      specialType = SpecialGemType.LIGHTNING;
      isSpecial = true;
    }
    
    for (const gem of gems) {
      if (gem.special !== SpecialGemType.NONE) {
        specialType = gem.special;
        isSpecial = true;
        break;
      }
    }
    
    return {
      gems: [...gems],
      length: gems.length,
      direction,
      isSpecial,
      specialType: isSpecial ? specialType : undefined
    };
  }
  
  getGemsToRemove(matches: Match[]): Gem[] {
    const gemsToRemove = new Set<Gem>();
    const positionsToRemove = new Set<string>();
    
    for (const match of matches) {
      for (const gem of match.gems) {
        gemsToRemove.add(gem);
        positionsToRemove.add(`${gem.position.row},${gem.position.col}`);
      }
      
      if (match.isSpecial && match.specialType) {
        for (const gem of match.gems) {
          if (gem.special !== SpecialGemType.NONE) {
            const specialPositions = this.getSpecialGemEffectPositions(gem);
            for (const pos of specialPositions) {
              const posKey = `${pos.row},${pos.col}`;
              if (!positionsToRemove.has(posKey)) {
                const specialGem = this.grid.getGem(pos);
                if (specialGem) {
                  gemsToRemove.add(specialGem);
                  positionsToRemove.add(posKey);
                }
              }
            }
          }
        }
      }
    }
    
    return Array.from(gemsToRemove);
  }
  
  private getSpecialGemEffectPositions(gem: Gem): Position[] {
    const positions: Position[] = [];
    
    if (gem.special === SpecialGemType.BOMB) {
      return getSurroundingPositions(gem.position);
    } else if (gem.special === SpecialGemType.LIGHTNING) {
      const rowPositions = getRowPositions(gem.position.row);
      const colPositions = getColumnPositions(gem.position.col);
      return [...rowPositions, ...colPositions].filter(pos => 
        !(pos.row === gem.position.row && pos.col === gem.position.col)
      );
    }
    
    return positions;
  }
  
  removeGems(gems: Gem[]): void {
    for (const gem of gems) {
      this.grid.setGem(gem.position, null);
    }
  }
  
  applyGravity(): { fellGems: Gem[]; emptyPositions: Position[] } {
    const fellGems: Gem[] = [];
    const emptyPositions: Position[] = [];
    
    for (let col = 0; col < GRID_SIZE; col++) {
      const columnGems: (Gem | null)[] = [];
      
      for (let row = 0; row < GRID_SIZE; row++) {
        const gem = this.grid.getGem({ row, col });
        columnGems.push(gem);
      }
      
      const nonNullGems: Gem[] = columnGems.filter((gem): gem is Gem => gem !== null);
      
      const newColumnGems: (Gem | null)[] = [];
      const emptyCount = GRID_SIZE - nonNullGems.length;
      
      for (let i = 0; i < emptyCount; i++) {
        newColumnGems.push(null);
      }
      
      for (const gem of nonNullGems) {
        newColumnGems.push(gem);
      }
      
      for (let row = 0; row < GRID_SIZE; row++) {
        const oldGem = columnGems[row];
        const newGem = newColumnGems[row];
        
        if (oldGem !== newGem) {
          if (newGem) {
            const oldPos = newGem.position;
            if (oldPos.row !== row) {
              newGem.isFalling = true;
              fellGems.push(newGem);
            }
          }
        }
        
        this.grid.setGem({ row, col }, newGem);
      }
      
      for (let row = 0; row < emptyCount; row++) {
        emptyPositions.push({ row, col });
      }
    }
    
    return { fellGems, emptyPositions };
  }
  
  fillEmptyPositions(emptyPositions: Position[]): Gem[] {
    const newGems: Gem[] = [];
    
    const columns: { [key: number]: Position[] } = {};
    for (const pos of emptyPositions) {
      if (!columns[pos.col]) {
        columns[pos.col] = [];
      }
      columns[pos.col].push(pos);
    }
    
    for (const colKey in columns) {
      const col = parseInt(colKey);
      const positions = columns[colKey];
      
      positions.sort((a, b) => a.row - b.row);
      
      for (let i = 0; i < positions.length; i++) {
        const pos = positions[i];
        const gem = createGem(pos);
        gem.isFalling = true;
        this.grid.setGem(pos, gem);
        newGems.push(gem);
      }
    }
    
    return newGems;
  }
  
  calculateScore(matches: Match[], comboMultiplier: number = 1): number {
    let totalScore = 0;
    
    for (const match of matches) {
      let baseScore = match.length * GAME_CONFIG.baseScorePerGem;
      
      if (match.length >= 4) {
        baseScore *= 1.5;
      }
      if (match.length >= 5) {
        baseScore *= 2;
      }
      
      if (match.isSpecial) {
        baseScore *= 1.5;
      }
      
      totalScore += baseScore;
    }
    
    return Math.floor(totalScore * comboMultiplier);
  }
  
  hasPossibleMoves(): boolean {
    const gems = this.grid.getAllGems();
    
    for (const gem of gems) {
      const { row, col } = gem.position;
      
      const rightPos = { row, col: col + 1 };
      if (this.grid.isValidPosition(rightPos)) {
        const rightGem = this.grid.getGem(rightPos);
        if (rightGem) {
          this.grid.swapGems(gem.position, rightPos);
          const matches = this.findAllMatches();
          this.grid.swapGems(gem.position, rightPos);
          
          if (matches.length > 0) {
            return true;
          }
        }
      }
      
      const downPos = { row: row + 1, col };
      if (this.grid.isValidPosition(downPos)) {
        const downGem = this.grid.getGem(downPos);
        if (downGem) {
          this.grid.swapGems(gem.position, downPos);
          const matches = this.findAllMatches();
          this.grid.swapGems(gem.position, downPos);
          
          if (matches.length > 0) {
            return true;
          }
        }
      }
    }
    
    return false;
  }
}
