import { GemType, GEM_TYPES_COUNT, Position, GRID_SIZE, Gem, SpecialGemType } from './types';

export function getRandomGemType(): GemType {
  const types = [GemType.RED, GemType.BLUE, GemType.GREEN, GemType.YELLOW, GemType.PURPLE];
  const index = Math.floor(Math.random() * types.length);
  return types[index];
}

export function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function createGem(position: Position, type?: GemType): Gem {
  return {
    id: generateId(),
    type: type || getRandomGemType(),
    special: SpecialGemType.NONE,
    position: { ...position },
    isMatched: false,
    isFalling: false
  };
}

export function isAdjacent(pos1: Position, pos2: Position): boolean {
  const rowDiff = Math.abs(pos1.row - pos2.row);
  const colDiff = Math.abs(pos1.col - pos2.col);
  return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
}

export function isValidPosition(pos: Position): boolean {
  return pos.row >= 0 && pos.row < GRID_SIZE && pos.col >= 0 && pos.col < GRID_SIZE;
}

export function positionsEqual(pos1: Position, pos2: Position): boolean {
  return pos1.row === pos2.row && pos1.col === pos2.col;
}

export function getSurroundingPositions(pos: Position): Position[] {
  const positions: Position[] = [];
  const directions = [
    { row: -1, col: -1 }, { row: -1, col: 0 }, { row: -1, col: 1 },
    { row: 0, col: -1 }, { row: 0, col: 1 },
    { row: 1, col: -1 }, { row: 1, col: 0 }, { row: 1, col: 1 }
  ];
  
  for (const dir of directions) {
    const newPos = { row: pos.row + dir.row, col: pos.col + dir.col };
    if (isValidPosition(newPos)) {
      positions.push(newPos);
    }
  }
  
  return positions;
}

export function getRowPositions(row: number): Position[] {
  const positions: Position[] = [];
  for (let col = 0; col < GRID_SIZE; col++) {
    positions.push({ row, col });
  }
  return positions;
}

export function getColumnPositions(col: number): Position[] {
  const positions: Position[] = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    positions.push({ row, col });
  }
  return positions;
}

export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}
