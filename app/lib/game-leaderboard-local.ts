import { mkdir, readFile, writeFile } from 'fs/promises';
import { dirname, join } from 'path';
import { GAME_LEVEL_IDS, type GameLevelId } from './game-levels';

export type LocalLeaderboardEntry = {
  id: string;
  name: string;
  score: number;
  submittedAt: number;
};

type LocalBoardFile = Partial<Record<GameLevelId, LocalLeaderboardEntry[]>>;

const DATA_PATH = join(process.cwd(), 'data', 'game-leaderboard.json');
const PRODUCTION_BOARD = 'https://www.easalesltd.co.uk/api/game-leaderboard';

export function localLeaderboardEnabled(): boolean {
  return process.env.NODE_ENV === 'development';
}

async function readBoard(): Promise<LocalBoardFile> {
  try {
    const raw = await readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw) as LocalBoardFile;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeBoard(board: LocalBoardFile): Promise<void> {
  await mkdir(dirname(DATA_PATH), { recursive: true });
  await writeFile(DATA_PATH, JSON.stringify(board, null, 2));
}

function rank(entries: LocalLeaderboardEntry[]) {
  return [...entries]
    .sort((a, b) => b.score - a.score || a.submittedAt - b.submittedAt)
    .slice(0, 40)
    .map((entry, index) => ({
      rank: index + 1,
      score: entry.score,
      name: entry.name,
      submittedAt: entry.submittedAt,
    }));
}

async function seedLevel(level: GameLevelId): Promise<LocalLeaderboardEntry[]> {
  try {
    const response = await fetch(`${PRODUCTION_BOARD}?level=${level}`, { cache: 'no-store' });
    if (!response.ok) return [];
    const data = (await response.json()) as {
      entries?: { name?: string; score?: number; submittedAt?: number }[];
    };
    if (!Array.isArray(data.entries)) return [];
    return data.entries
      .filter((entry) => typeof entry.score === 'number' && typeof entry.name === 'string')
      .map((entry, index) => ({
        id: `seed-${level}-${index}`,
        name: entry.name as string,
        score: Math.floor(entry.score as number),
        submittedAt: typeof entry.submittedAt === 'number' ? entry.submittedAt : 0,
      }));
  } catch {
    return [];
  }
}

export async function readLocalLeaderboard(level: GameLevelId) {
  const board = await readBoard();
  let entries = board[level] ?? [];
  if (entries.length === 0) {
    entries = await seedLevel(level);
    if (entries.length > 0) {
      board[level] = entries;
      await writeBoard(board);
    }
  }
  return rank(entries);
}

export async function addLocalLeaderboardScore(
  level: GameLevelId,
  entry: LocalLeaderboardEntry,
): Promise<void> {
  const board = await readBoard();
  const entries = board[level] ?? [];
  entries.push(entry);
  board[level] = entries
    .sort((a, b) => b.score - a.score || a.submittedAt - b.submittedAt)
    .slice(0, 500);
  await writeBoard(board);
}

export function isLocalLeaderboardLevel(level: string): level is GameLevelId {
  return (GAME_LEVEL_IDS as readonly string[]).includes(level);
}
