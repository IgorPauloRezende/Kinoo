import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  fetchPopularCatalogItems,
  fetchTitleDetails,
  fetchTmdbImageConfiguration,
  fetchTrendingItems,
  type TmdbLang,
  type TmdbMappedItem,
  type TmdbMediaScope,
  type TmdbSnapshot,
} from './tmdbHelpers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.resolve(__dirname, '../public/tmdb-snapshot.json');

const LANGS: TmdbLang[] = ['pt', 'en', 'es'];
const SCOPES: TmdbMediaScope[] = ['all', 'movie', 'tv'];

async function run() {
  const apiKey = process.env.TMDB_API_KEY?.trim();

  if (!apiKey) {
    console.log('TMDB_API_KEY is not set; skipping TMDB static snapshot generation.');
    if (fs.existsSync(OUTPUT_PATH)) {
      fs.unlinkSync(OUTPUT_PATH);
    }
    return;
  }

  console.log('Generating TMDB snapshot for static deployment...');

  const configuration = await fetchTmdbImageConfiguration(apiKey);

  const trending: TmdbSnapshot['trending'] = {
    pt: {all: [], movie: [], tv: []},
    en: {all: [], movie: [], tv: []},
    es: {all: [], movie: [], tv: []},
  };

  const catalog: TmdbSnapshot['catalog'] = {
    pt: [],
    en: [],
    es: [],
  };

  const uniqueTitles = new Map<string, {mediaType: 'movie' | 'tv'; tmdbId: number}>();

  const registerItems = (items: TmdbMappedItem[]) => {
    for (const item of items) {
      if (!uniqueTitles.has(item.id)) {
        uniqueTitles.set(item.id, {mediaType: item.mediaType, tmdbId: item.tmdbId});
      }
    }
  };

  await Promise.all([
    ...LANGS.flatMap((lang) =>
      SCOPES.map(async (scope) => {
        const items = await fetchTrendingItems(apiKey, lang, scope, configuration);
        trending[lang][scope] = items;
        registerItems(items);
      }),
    ),
    ...LANGS.map(async (lang) => {
      const items = await fetchPopularCatalogItems(apiKey, lang);
      catalog[lang] = items;
    }),
  ]);

  const details: TmdbSnapshot['details'] = {};
  const entries = Array.from(uniqueTitles.entries());
  const BATCH_SIZE = 6;

  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = entries.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async ([key, meta]) => {
        details[key] = {};
        await Promise.all(
          LANGS.map(async (lang) => {
            try {
              details[key][lang] = await fetchTitleDetails(
                apiKey,
                meta.mediaType,
                meta.tmdbId,
                lang,
              );
            } catch {
              // Skip individual detail failure so snapshot still succeeds
            }
          }),
        );
      }),
    );
  }

  const snapshot: TmdbSnapshot = {
    generatedAt: new Date().toISOString(),
    configuration,
    trending,
    catalog,
    details,
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), {recursive: true});
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(snapshot));
  console.log(`TMDB snapshot written (${entries.length} detailed titles).`);
}

run().catch((err) => {
  console.warn('TMDB snapshot generation failed:', err instanceof Error ? err.message : err);
  if (fs.existsSync(OUTPUT_PATH)) {
    fs.unlinkSync(OUTPUT_PATH);
  }
});
