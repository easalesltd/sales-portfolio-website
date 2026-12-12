#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const { londonCalendarDate, parseFixturesFromSource } = require('./lib/english-pyramid-fixture-lib.cjs');
const {
  validateManualMatchesAgainstFixtures,
} = require('./lib/sweepstake-ledger-validation.cjs');
const {
  DEFAULT_UPDATE_DELAY_MINUTES,
  resolveFixtureKickoff,
} = require('./lib/english-pyramid-due-fixtures-lib.cjs');
const {
  collectLivePatches,
  describePatches,
} = require('./lib/english-pyramid-schedule-reconcile.cjs');
const {
  DEFAULT_HARD_OVERDUE_MINUTES,
  classifyUnrecordedFixtureOverdue,
} = require('./lib/english-pyramid-overdue-classification.cjs');
const {
  collectDuplicateDirectedPairs,
  collectSameDayClubClashes,
  collectFixtureCountMismatches,
  collectPastUnrecordedFixtures,
  describeIntegrityErrors,
  formatPlayedGameAudit,
  parseFantasyPlayersFromSource,
  summarizePlayedGames,
} = require('./lib/english-pyramid-fixture-integrity.cjs');

const repoRoot = path.resolve(__dirname, '..');
const dataPath = path.join(repoRoot, 'app/data/english-pyramid-fantasy.ts');
const source = fs.readFileSync(dataPath, 'utf8');

const DEFAULT_RESULT_FINALITY_BUFFER_MINUTES = DEFAULT_UPDATE_DELAY_MINUTES;

const resultFinalityBufferMinutes = Number.parseInt(
  process.env.ENGLISH_PYRAMID_RESULT_FINALITY_BUFFER_MINUTES ||
    `${DEFAULT_RESULT_FINALITY_BUFFER_MINUTES}`,
  10,
);
const now = process.env.ENGLISH_PYRAMID_NOW
  ? new Date(process.env.ENGLISH_PYRAMID_NOW)
  : new Date();

if (!Number.isFinite(resultFinalityBufferMinutes) || resultFinalityBufferMinutes < 0) {
  throw new Error(
    `Invalid ENGLISH_PYRAMID_RESULT_FINALITY_BUFFER_MINUTES value: ${process.env.ENGLISH_PYRAMID_RESULT_FINALITY_BUFFER_MINUTES}`,
  );
}

if (Number.isNaN(now.getTime())) {
  throw new Error(`Invalid ENGLISH_PYRAMID_NOW value: ${process.env.ENGLISH_PYRAMID_NOW}`);
}

function extractConstArray(name) {
  const match = source.match(
    new RegExp(`export const ${name}[\\s\\S]*?= \\[([\\s\\S]*?)\\](?: as const)?;`),
  );
  if (!match) {
    throw new Error(`Unable to find ${name} in ${dataPath}`);
  }
  return match[1];
}

function readNumber(objectSource, key, label, fallback = undefined) {
  const match = objectSource.match(new RegExp(`${key}: (\\d+)`));
  if (!match) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Unable to parse ${label} from manual match:\n${objectSource}`);
  }
  return Number.parseInt(match[1], 10);
}

function readString(objectSource, pattern, label) {
  const match = objectSource.match(pattern);
  if (!match) {
    throw new Error(`Unable to parse ${label} from manual match:\n${objectSource}`);
  }
  return match[1];
}

function parseManualMatches() {
  const matchesSource = extractConstArray('ENGLISH_PYRAMID_MANUAL_MATCHES');
  const objectPattern = /\{\s*(?:\/\*\*[\s\S]*?\*\/\s*)?id: '[^']+',[\s\S]*?\n\s{2}\}/g;

  return [...matchesSource.matchAll(objectPattern)].map((match) => {
    const objectSource = match[0];
    return {
      id: readString(objectSource, /id: '([^']+)'/, 'id'),
      utcDate: readString(objectSource, /utcDate: '([^']+)'/, 'utcDate'),
      homeTla: readString(
        objectSource,
        /homeTeam: \{ name: '(?:\\.|[^'\\])*', tla: '([^']+)' \}/,
        'home team TLA',
      ),
      awayTla: readString(
        objectSource,
        /awayTeam: \{ name: '(?:\\.|[^'\\])*', tla: '([^']+)' \}/,
        'away team TLA',
      ),
      homeGoals: readNumber(objectSource, 'homeGoals', 'homeGoals'),
      awayGoals: readNumber(objectSource, 'awayGoals', 'awayGoals'),
      homeRedCards: readNumber(objectSource, 'homeRedCards', 'homeRedCards', 0),
      awayRedCards: readNumber(objectSource, 'awayRedCards', 'awayRedCards', 0),
    };
  });
}

async function validateOverdueFixturesWithEspn(seenIds, fixtures, errors) {
  const cache = new Map();

  for (const fixture of fixtures) {
    if (seenIds.has(fixture.id)) continue;

    const kickoffInfo = await resolveFixtureKickoff(
      {
        id: fixture.id,
        utcDate: fixture.utcDate,
        homeTla: fixture.homeTla,
        awayTla: fixture.awayTla,
        homeName: fixture.homeTla,
        awayName: fixture.awayTla,
      },
      now,
      resultFinalityBufferMinutes,
      cache,
    );

    const effectiveKickoff = new Date(kickoffInfo.effectiveUtcDate);
    const minutesSinceKickoff = (now.getTime() - effectiveKickoff.getTime()) / 60000;
    const verdict = classifyUnrecordedFixtureOverdue({
      minutesSinceKickoff,
      bufferMinutes: resultFinalityBufferMinutes,
      hardOverdueMinutes: DEFAULT_HARD_OVERDUE_MINUTES,
      espnMatch: kickoffInfo.espnMatch,
      espnLookupFailed: kickoffInfo.espnLookupFailed === true,
      espnApplicable: kickoffInfo.espnApplicable === true,
    });

    if (!verdict.overdue) {
      if (verdict.reason !== 'within-buffer') {
        const espnNote = kickoffInfo.espnMatch?.period
          ? ` ESPN ${kickoffInfo.espnMatch.period}.`
          : '';
        console.log(
          `Waiting on ${fixture.id}: ${verdict.reason} (${Math.floor(minutesSinceKickoff)}m after kick-off).${espnNote}`,
        );
      }
      continue;
    }

    const delayNote = kickoffInfo.isDelayed
      ? ` (ESPN kick-off ${kickoffInfo.effectiveUtcDate}, delayed ${kickoffInfo.delayMinutes}m from schedule)`
      : '';
    if (verdict.reason === 'stale-listing') {
      errors.push(
        `${fixture.id}: ESPN has no ${fixture.homeTla} vs ${fixture.awayTla} on this date ${Math.floor(minutesSinceKickoff)}m after kick-off. Rewrite the fixture to the rearranged date or mark it postponed.`,
      );
      continue;
    }
    errors.push(
      `${fixture.id}: kicked off ${Math.floor(minutesSinceKickoff)} minutes ago but has no manual result yet (${verdict.reason})${delayNote}`,
    );
  }
}

async function main() {
const manualMatches = parseManualMatches();
const seenIds = new Set(manualMatches.map((match) => match.id));
const errors = [];
const parsedFixtures = parseFixturesFromSource(source);
const fixtures = parsedFixtures.map((fixture) => ({
  id: fixture.id,
  utcDate: fixture.utcDate,
  homeTla: fixture.homeTeam.tla,
  awayTla: fixture.awayTeam.tla,
  postponed: fixture.postponed === true,
}));

validateManualMatchesAgainstFixtures(manualMatches, fixtures, errors, {
  requireAllInFixtures: true,
});

for (const match of manualMatches) {
  const idDay = match.id.slice(0, 10);
  const matchDay = londonCalendarDate(match.utcDate);
  if (matchDay && idDay !== matchDay) {
    errors.push(
      `${match.id}: ledger utcDate is London ${matchDay}, but the fixture id is dated ${idDay}.`,
    );
  }
  const fixture = fixtures.find((row) => row.id === match.id);
  if (fixture) {
    const fixtureDay = londonCalendarDate(fixture.utcDate);
    if (matchDay && fixtureDay && matchDay !== fixtureDay) {
      errors.push(
        `${match.id}: ledger was played on ${matchDay} but the fixtures list is dated ${fixtureDay}.`,
      );
    }
  }
}

const recordedIds = seenIds;
errors.push(
  ...describeIntegrityErrors({
    duplicates: collectDuplicateDirectedPairs(parsedFixtures),
    sameDayClashes: collectSameDayClubClashes(parsedFixtures),
    countMismatches: collectFixtureCountMismatches(parsedFixtures),
    pastUnrecorded: collectPastUnrecordedFixtures(parsedFixtures, recordedIds, now),
  }),
);

const playedAudit = summarizePlayedGames(
  parseFantasyPlayersFromSource(source),
  parsedFixtures,
  recordedIds,
  now,
);
console.log(formatPlayedGameAudit(playedAudit));
if (!playedAudit.balanced) {
  errors.push(
    'Played-game audit: recorded results do not match past league fixtures (a result is missing, extra, or attached to a rearranged date).',
  );
}

await validateOverdueFixturesWithEspn(
  seenIds,
  fixtures.filter((fixture) => !fixture.postponed),
  errors,
);

try {
  const schedulePatches = await collectLivePatches(source, { now });
  for (const line of describePatches(schedulePatches)) {
    errors.push(`Live schedule drift: ${line}`);
  }
} catch (error) {
  console.warn(
    `Live schedule reconcile unavailable (${error instanceof Error ? error.message : error}); skipped.`,
  );
}

if (errors.length > 0) {
  console.error('English pyramid manual match validation failed:');
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(
  `Validated ${manualMatches.length} English pyramid manual match(es); result finality buffer is ${resultFinalityBufferMinutes} minutes after kick-off.`,
);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
