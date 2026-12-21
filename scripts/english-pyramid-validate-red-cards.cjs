#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const {
  espnDateParamFromUtcDate,
  espnSlugForTeamCode,
  fetchEspnScoreboardForSlugAndDate,
  findEspnEventForFixture,
  parseEspnScoreboard,
} = require('./lib/english-pyramid-espn-scoreboard.cjs');
const { fetchFotMobResultForFixture } = require('./lib/english-pyramid-fotmob.cjs');
const {
  OUR_NLN_NLS_CODES,
  fetchBbcNlnNlsResultIndex,
} = require('./lib/english-pyramid-fwp-nln-nls.cjs');

const repoRoot = path.resolve(__dirname, '..');
const dataPath = path.join(repoRoot, 'app/data/english-pyramid-fantasy.ts');
const source = fs.readFileSync(dataPath, 'utf8');

/**
 * Cards shown on the day and later removed. ESPN still counts them.
 * home/away are the number of those rescinded cards on each side.
 */
const RESCINDED_RED_CARDS = {
  '2026-09-05-mil-bol': { home: 1, away: 1 },
  '2026-10-10-cam-blp': { away: 1 },
  '2026-10-10-sun-bha': { away: 1 },
  '2026-10-24-rot-shr': { away: 1 },
  '2026-11-22-liv-mun': { away: 1 },
  '2026-11-28-qpr-shu': { away: 1 },
  '2026-12-04-shu-whu': { home: 1 },
};

const IGNORED_ESPN_STATUSES = new Set([
  'scheduled',
  'postponed',
  'canceled',
  'cancelled',
  'delayed',
  'suspended',
]);

function extractConstArray(name) {
  const match = source.match(
    new RegExp(`export const ${name}[\\s\\S]*?= \\[([\\s\\S]*?)\\](?: as const)?;`),
  );
  if (!match) {
    throw new Error(`Unable to find ${name} in ${dataPath}`);
  }
  return match[1];
}

function readNumber(objectSource, key, fallback = 0) {
  const match = objectSource.match(new RegExp(`${key}: (\\d+)`));
  return match ? Number.parseInt(match[1], 10) : fallback;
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
      homeName: readString(
        objectSource,
        /homeTeam: \{ name: '((?:\\'|[^'])*)', tla: '[^']+' \}/,
        'home team name',
      ).replace(/\\'/g, "'"),
      homeTla: readString(
        objectSource,
        /homeTeam: \{ name: '(?:\\'|[^'])*', tla: '([^']+)' \}/,
        'home team TLA',
      ),
      awayName: readString(
        objectSource,
        /awayTeam: \{ name: '((?:\\'|[^'])*)', tla: '[^']+' \}/,
        'away team name',
      ).replace(/\\'/g, "'"),
      awayTla: readString(
        objectSource,
        /awayTeam: \{ name: '(?:\\'|[^'])*', tla: '([^']+)' \}/,
        'away team TLA',
      ),
      homeGoals: readNumber(objectSource, 'homeGoals'),
      awayGoals: readNumber(objectSource, 'awayGoals'),
      homeRedCards: readNumber(objectSource, 'homeRedCards'),
      awayRedCards: readNumber(objectSource, 'awayRedCards'),
    };
  });
}

const { isEspnFinalPeriod } = require('./lib/world-cup-espn-finals.cjs');

async function loadEspnEventsForMatch(match, cache) {
  const slug =
    espnSlugForTeamCode(match.homeTla) ??
    espnSlugForTeamCode(match.awayTla);
  const dateParam = espnDateParamFromUtcDate(match.utcDate);
  if (!slug || !dateParam) return null;

  const cacheKey = `${slug}:${dateParam}`;
  if (!cache.has(cacheKey)) {
    const payload = await fetchEspnScoreboardForSlugAndDate(slug, dateParam);
    cache.set(cacheKey, parseEspnScoreboard(payload, slug, IGNORED_ESPN_STATUSES));
  }

  return findEspnEventForFixture(cache.get(cacheKey), match.homeTla, match.awayTla);
}

async function main() {
  const manualMatches = parseManualMatches();
  const errors = [];
  const espnChecked = [];
  const fotMobChecked = [];
  let bbcChecked = 0;
  const espnCache = new Map();
  const fotMobCache = { day: new Map(), detail: new Map() };
  let bbcIndex = null;
  try {
    bbcIndex = await fetchBbcNlnNlsResultIndex();
  } catch (error) {
    console.warn(
      `Skipping BBC National League North/South score check: ${error instanceof Error ? error.message : error}`,
    );
  }

  for (const match of manualMatches) {
    const slug =
      espnSlugForTeamCode(match.homeTla) ??
      espnSlugForTeamCode(match.awayTla);
    let espnMatch;
    try {
      espnMatch = await loadEspnEventsForMatch(match, espnCache);
    } catch (error) {
      console.warn(
        `Skipping ESPN red-card check for ${match.id}: ${error instanceof Error ? error.message : error}`,
      );
    }

    if (espnMatch && isEspnFinalPeriod(espnMatch.period)) {
      if (
        espnMatch.homeGoals !== match.homeGoals ||
        espnMatch.awayGoals !== match.awayGoals
      ) {
        errors.push(
          `${match.id}: ledger score ${match.homeGoals}-${match.awayGoals} but ESPN reports ${espnMatch.homeGoals}-${espnMatch.awayGoals}`,
        );
      } else {
        espnChecked.push(match.id);

        const rescinded = RESCINDED_RED_CARDS[match.id] ?? {};
        const homeComparable = match.homeRedCards + (rescinded.home ?? 0);
        const awayComparable = match.awayRedCards + (rescinded.away ?? 0);
        if (homeComparable < espnMatch.homeRedCards) {
          errors.push(
            `${match.id}: ledger homeRedCards=${match.homeRedCards} but ESPN reports ${espnMatch.homeRedCards}`,
          );
        }
        if (awayComparable < espnMatch.awayRedCards) {
          errors.push(
            `${match.id}: ledger awayRedCards=${match.awayRedCards} but ESPN reports ${espnMatch.awayRedCards}`,
          );
        }
      }
    }

    if (
      bbcIndex &&
      (OUR_NLN_NLS_CODES.has(match.homeTla) || OUR_NLN_NLS_CODES.has(match.awayTla))
    ) {
      const bbcMatch = bbcIndex.get(
        `${match.utcDate.slice(0, 10)}|${match.homeTla}|${match.awayTla}`,
      );
      if (bbcMatch) {
        bbcChecked += 1;
        if (bbcMatch.homeGoals !== match.homeGoals || bbcMatch.awayGoals !== match.awayGoals) {
          errors.push(
            `${match.id}: ledger score ${match.homeGoals}-${match.awayGoals} but BBC Sport reports ${bbcMatch.homeGoals}-${bbcMatch.awayGoals}`,
          );
        }
      }
    }

    if (slug === 'eng.5') {
      try {
        const fotMobMatch = await fetchFotMobResultForFixture(match, fotMobCache);
        if (!fotMobMatch) continue;
        if (
          fotMobMatch.homeGoals !== match.homeGoals ||
          fotMobMatch.awayGoals !== match.awayGoals
        ) {
          console.warn(`Skipping FotMob red-card check for ${match.id}: final score differs.`);
          continue;
        }

        fotMobChecked.push(match.id);
        if (match.homeRedCards < fotMobMatch.homeRedCards) {
          errors.push(
            `${match.id}: ledger homeRedCards=${match.homeRedCards} but FotMob reports ${fotMobMatch.homeRedCards}`,
          );
        }
        if (match.awayRedCards < fotMobMatch.awayRedCards) {
          errors.push(
            `${match.id}: ledger awayRedCards=${match.awayRedCards} but FotMob reports ${fotMobMatch.awayRedCards}`,
          );
        }
      } catch (error) {
        console.warn(
          `Skipping FotMob red-card check for ${match.id}: ${error instanceof Error ? error.message : error}`,
        );
      }
    }
  }

  if (errors.length > 0) {
    console.error('English pyramid score and red-card validation failed:');
    for (const error of errors) {
      console.error(`- ${error}`);
    }
    process.exit(1);
  }

  console.log(
    `Validated English pyramid scores and red cards against ESPN for ${espnChecked.length} ledger match(es), ` +
      `BBC Sport for ${bbcChecked} National League North/South match(es), ` +
      `and FotMob for ${fotMobChecked.length} National League match(es).`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
