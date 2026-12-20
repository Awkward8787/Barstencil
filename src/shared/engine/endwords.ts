import { isBareModifier } from "./lexicon";
import { LEXICON, type Lexeme, type LexPos } from "./lexiconBank";
import { codaClass, countSyllables, syllabify } from "./phonetics";

export interface EndQuery {
  poses: readonly LexPos[];
  minSyllables: number;
  maxSyllables: number;
  themeId: string;
  seed: number;
  sectionIndex: number;
  bar: number;
  bannedStems: ReadonlySet<string>;
}

interface Bucket {
  key: string;
  words: string[];
}

const CACHE = new Map<string, Bucket[]>();

const ALLOW = new Set(
  `store floor door more pour shore core bore chore tore roar four war
go slow flow dough toe crow row show blow grow throw snow low know woe hoe foe
pain gain lane brain train cane stain chain vein main
seat street beat heat meat treat fleet wheat sheet receipt deceit elite
money funny sunny bunny
glove dove shove
garden jacket racket hamper camper master
back pack rack sack tack track black stack
mail tail rail jail nail pail
cake lake brake stake
hall wall fall ball mall tall call
lamp ramp camp damp
van plan man can fan pan
hand land band stand sand
car bar star jar tar
yard card hard guard
cash dash flash crash trash
hat cat flat mat bat rat
day way stay play gray pray
need feed speed seed weed
bell cell tell well yell shell
rest chest guest west nest test
ice slice dice rice vice spice
brick stick kick pick trick click
ride side hide tide wide pride
night sight might fight right tight
phone stone tone bone cone lone
glass grass brass class mass
truck luck buck duck
ring string thing wing king
coat note boat vote
bed red thread spread
key keys tree street free
city pity pretty
room boom gloom tomb
porch torch scorch
truck bed grass porch phone glass receipt jacket engine whiskey boots parish leather pendant dashboard motel sink pillow fridge coupe pew coat stitch hem lamp oil lobby text thread county witness court board basement cipher ledger alibi
kitchen bedroom bathroom hallway closet attic garage driveway chapel station plaza square market rooftop sidewalk curb creek river bridge harbor downtown motel hotel lobby
fatality mentality brutality vitality reality formality morality hospitality personality nationality
celebration dedication replication implication publication medication invitation station
operator generator alligator navigator elevator decorator
ordinary visionary cautionary stationary`.split(/\s+/),
);

function canEnd(word: string): boolean {
  return ALLOW.has(word) && !isBareModifier(word);
}

function stemOf(word: string): string {
  const value = word.toLowerCase();
  if (value.endsWith("ies") && value.length > 4) return `${value.slice(0, -3)}y`;
  if (value.endsWith("es") && value.length > 4) return value.slice(0, -2);
  if (value.endsWith("s") && !value.endsWith("ss") && value.length > 3) return value.slice(0, -1);
  return value;
}

function depthFor(minSyllables: number): number {
  if (minSyllables >= 3) return 3;
  if (minSyllables >= 2) return 2;
  return 1;
}

function keyOf(word: string, depth: number): string {
  const tail = syllabify(word).slice(-depth);
  if (tail.length < depth) return "";
  return tail.map((part) => `${part.family}:${codaClass(part.coda)}`).join("/");
}

const KNOWN = new Set(LEXICON.filter((entry) => entry.pos === "noun" || entry.pos === "plural" || entry.pos === "place").map((entry) => entry.word));
const SOURCE: readonly Lexeme[] = [
  ...LEXICON,
  ...[...ALLOW].filter((word) => !KNOWN.has(word)).map((word) => ({ word, pos: "noun" as const, themes: ["general"] as const })),
];

function collect(poses: readonly LexPos[], min: number, max: number, themeId: string | null, depth: number): Bucket[] {
  const groups = new Map<string, string[]>();
  for (const entry of SOURCE) {
    if (!poses.includes(entry.pos) || !canEnd(entry.word)) continue;
    if (themeId && !entry.themes.includes(themeId) && !entry.themes.includes("general")) continue;
    const syllables = countSyllables(entry.word);
    if (syllables < min || syllables > max) continue;
    const key = keyOf(entry.word, depth);
    if (!key) continue;
    const list = groups.get(key) ?? [];
    list.push(entry.word);
    groups.set(key, list);
  }
  return [...groups.entries()]
    .filter((entry) => entry[1].length >= 2)
    .map(([key, words]) => ({ key, words: [...new Set(words)].sort() }))
    .sort((left, right) => left.key.localeCompare(right.key));
}

function bucketsFor(poses: readonly LexPos[], min: number, max: number, themeId: string): Bucket[] {
  const id = `${poses.join(",")}|${min}|${max}|${themeId}`;
  const cached = CACHE.get(id);
  if (cached) return cached;
  const depth = depthFor(min);
  let buckets = collect(poses, min, max, themeId, depth);
  if (buckets.length < 2) buckets = collect(poses, min, max, null, depth);
  if (buckets.length < 2 && min > 1) buckets = collect(poses, min, Math.max(max, min + 2), null, depth);
  CACHE.set(id, buckets);
  return buckets;
}

export function selectEndWord(query: EndQuery): string {
  const fallback = query.minSyllables >= 3 ? "reality" : "garden";
  const buckets = bucketsFor(query.poses, query.minSyllables, query.maxSyllables, query.themeId);
  if (buckets.length === 0) return fallback;
  const runIndex = Math.floor((Math.max(1, query.bar) - 1) / 2);
  const shift = query.sectionIndex * 3 + (query.seed % buckets.length);
  const bucket = buckets[(runIndex + shift) % buckets.length];
  if (!bucket) return fallback;
  const usable = bucket.words.filter((word) => !query.bannedStems.has(stemOf(word)));
  const pool = usable.length > 0 ? usable : bucket.words;
  return pool[(query.bar + query.sectionIndex + query.seed) % pool.length] ?? fallback;
}

export function stemSet(text: string): Set<string> {
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  return new Set(words.map((word) => stemOf(word.replace(/'/g, ""))));
}
