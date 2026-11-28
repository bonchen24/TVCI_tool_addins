import { normalizeDictionaryTerm } from "./ignore-rules";
import type { DictionaryProvider } from "./types";

const USER_DICT_STORAGE_KEY = "tvci_spellcheck_user_words";
let cachedDictionaryPromise: Promise<DictionaryProvider> | undefined;

function stripVietnameseTones(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

export function parseDictionaryLines(raw: string, skipFirstCountLine = false): string[] {
  const lines = raw.split(/\r?\n/);
  const start = skipFirstCountLine && /^\d+$/.test((lines[0] || "").trim()) ? 1 : 0;
  const words: string[] = [];
  for (let i = start; i < lines.length; i++) {
    const clean = lines[i].split("/")[0].trim();
    if (clean) words.push(clean);
  }
  return words;
}

export function createVietnameseDictionary(
  dicWords: Iterable<string>,
  baseWords: Iterable<string> = [],
): DictionaryProvider {
  const wordSet = new Set<string>();
  const toneBuckets = new Map<string, string[]>();

  const addWord = (raw: string) => {
    const norm = normalizeDictionaryTerm(raw);
    if (!norm) return;
    if (!wordSet.has(norm)) {
      wordSet.add(norm);
      const bucketKey = stripVietnameseTones(norm);
      const bucket = toneBuckets.get(bucketKey);
      if (bucket) bucket.push(norm);
      else toneBuckets.set(bucketKey, [norm]);
    }
  };

  for (const w of dicWords) addWord(w);
  for (const w of baseWords) addWord(w);

  // ponytail: pure Set + tone-bucket + bounded edit-distance suggestions; upgrade to full Hunspell/nspell only if affix rules are introduced.
  return {
    has(word: string): boolean {
      const norm = normalizeDictionaryTerm(word);
      return Boolean(norm) && wordSet.has(norm);
    },
    suggest(word: string): string[] {
      const norm = normalizeDictionaryTerm(word);
      if (!norm) return [];
      const sameTones = toneBuckets.get(stripVietnameseTones(norm)) ?? [];
      if (sameTones.length > 0) {
        return sameTones.slice(0, 5);
      }
      const candidates: Array<{ word: string; dist: number }> = [];
      for (const candidate of wordSet) {
        if (Math.abs(candidate.length - norm.length) > 1) continue;
        if (candidate[0] !== norm[0] && stripVietnameseTones(candidate[0]) !== stripVietnameseTones(norm[0])) {
          continue;
        }
        const dist = editDistance(norm, candidate);
        if (dist <= 2) {
          candidates.push({ word: candidate, dist });
          if (candidates.length >= 25) break;
        }
      }
      candidates.sort((a, b) => a.dist - b.dist);
      return candidates.slice(0, 5).map((c) => c.word);
    },
  };
}

export async function loadVietnameseDictionary(fetcher: typeof fetch = fetch): Promise<DictionaryProvider> {
  if (!cachedDictionaryPromise) {
    cachedDictionaryPromise = (async () => {
      const [dicRes, baseRes] = await Promise.all([
        fetcher("/spellcheck/vi.dic", { cache: "force-cache" }),
        fetcher("/spellcheck/vi-base.txt", { cache: "force-cache" }),
      ]);
      if (!dicRes.ok) throw new Error(`Không tải được từ điển chính tả (vi.dic: ${dicRes.status}).`);
      const dicText = new TextDecoder("utf-8").decode(await dicRes.arrayBuffer());
      const baseText = baseRes.ok ? new TextDecoder("utf-8").decode(await baseRes.arrayBuffer()) : "";
      return createVietnameseDictionary(
        parseDictionaryLines(dicText, true),
        parseDictionaryLines(baseText, false),
      );
    })();
  }
  return cachedDictionaryPromise;
}

export function loadUserDictionaryWords(): string[] {
  try {
    const raw = localStorage.getItem(USER_DICT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((item) => String(item).trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function addUserDictionaryWord(word: string): string[] {
  const clean = word.normalize("NFC").trim();
  if (!clean) return loadUserDictionaryWords();
  const current = loadUserDictionaryWords();
  const norm = normalizeDictionaryTerm(clean);
  if (!current.some((item) => normalizeDictionaryTerm(item) === norm)) {
    const next = [...current, clean];
    try {
      localStorage.setItem(USER_DICT_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    return next;
  }
  return current;
}
