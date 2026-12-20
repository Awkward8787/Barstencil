export interface SyllablePart {
  text: string;
  nucleus: string;
  coda: string;
  family: string;
  stress: 0 | 1 | 2;
  rColored: boolean;
}

export interface RhymeOptions {
  lazy?: boolean;
  minSyllables?: number;
  maxSyllables?: number;
}

export interface RhymeComparison {
  score: number;
  kind: "perfect" | "slant" | "none";
  sharedSyllables: number;
}

export interface RhymeHit {
  word: string;
  score: number;
  kind: RhymeComparison["kind"];
}

const KEEP_TRAILING_E = new Set(["create", "creates"]);

const SYLLABLE_OVERRIDES: Record<string, number> = {
  "you're": 1,
  youre: 1,
  create: 2,
  creates: 2,
  every: 2,
  everyones: 3,
  business: 2,
  camera: 3,
  chocolate: 3,
  different: 3,
  evening: 2,
  family: 3,
  favorite: 3,
  favourite: 3,
  general: 3,
  interesting: 4,
  comfortable: 4,
  vegetable: 4,
  wednesday: 2,
  separate: 3,
};

/**
 * Compact songwriting pronunciations. Each entry is
 * `word stressFamily.coda stressFamily.coda`.
 * Stress is 0, 1, or 2. Family codes stay split (ih/iy, uh/uw, ow/aw).
 */
const EXCEPTION_TABLE = `
every 1eh.v 0iy
bit 1ih.t
beat 1iy.t
good 1uh.d
food 1uw.d
home 1ow.m
come 1uh.m
love 1uh.v
glove 1uh.v
dove 1uh.v
shove 1uh.v
blood 1uh.d
flood 1uh.d
floor 1or.r
door 1or.r
store 1or.r
more 1or.r
pour 1or.r
shore 1or.r
core 1or.r
bore 1or.r
chore 1or.r
tore 1or.r
roar 1or.r
four 1or.r
war 1or.r
coat 1ow.t
money 1uh.n 0iy
honey 1uh.n 0iy
funny 1uh.n 0iy
sunny 1uh.n 0iy
bunny 1uh.n 0iy
pain 1ey.n
rain 1ey.n
gain 1ey.n
lane 1ey.n
brain 1ey.n
train 1ey.n
cane 1ey.n
stain 1ey.n
chain 1ey.n
vein 1ey.n
main 1ey.n
receipt 0ih.s 1iy.t
deceit 0ih.s 1iy.t
elite 0ih.l 1iy.t
conceit 0ih.n.s 1iy.t
fleet 1iy.t
seat 1iy.t
street 1iy.t
treat 1iy.t
heat 1iy.t
meat 1iy.t
wheat 1iy.t
neat 1iy.t
sheet 1iy.t
complete 0ah.m.pl 1iy.t
dough 1ow
go 1ow
slow 1ow
flow 1ow
though 1ow
low 1ow
know 1ow
show 1ow
blow 1ow
grow 1ow
throw 1ow
snow 1ow
toe 1ow
crow 1ow
row 1ow
sew 1ow
woe 1ow
hoe 1ow
foe 1ow
martian 1ar.r 0ih.n
jordans 1ar.r 0ah.nz
garden 1ar.r 0eh.n
harden 1ar.r 0eh.n
harvest 1ar.r 0eh.st
computer 0ah.m 1yuw 0er
walking 1ao.k 0ih.n
walkin 1ao.k 0ih.n
talking 1ao.k 0ih.n
talkin 1ao.k 0ih.n
create 0iy 1ey.t
creates 0iy 1ey.ts
beautiful 1yuw.t 0ih.f 0ah.l
fire 1ay.r
desire 0ih.z 1ay.r
table 1ey.b 0ah.l
fatality 0ah 1ae.t 0ih.l 0iy
mentality 0eh.n 1ae.t 0ih.l 0iy
brutality 0uw 1ae.t 0ih.l 0iy
vitality 0ay 1ae.t 0ih.l 0iy
reality 0iy 1ae.t 0ih.l 0iy
formality 0or 1ae.t 0ih.l 0iy
morality 0or 1ae.t 0ih.l 0iy
hospitality 0ah.s 0ih 1ae.t 0ih.l 0iy
personality 0er.s 0ih 1ae.t 0ih.l 0iy
nationality 0ae.sh 0ih 1ae.t 0ih.l 0iy
celebration 0s 0eh.l 0ah.br 1ey.sh 0ah.n
dedication 0eh.d 0ih.k 1ey.sh 0ah.n
replication 0eh.pl 0ih.k 1ey.sh 0ah.n
implication 0ih.m 0ih.k 1ey.sh 0ah.n
publication 0uh.b 0ih.k 1ey.sh 0ah.n
medication 0eh.d 0ih.k 1ey.sh 0ah.n
invitation 0ih.n 0ih.v 1ey.t 1ey.sh 0ah.n
station 1ey.sh 0ah.n
ordinary 1or.d 0ih.n 0eh.r 0iy
visionary 1ih.zh 0ih.n 0eh.r 0iy
cautionary 1aw.sh 0ih.n 0eh.r 0iy
stationary 1ey.sh 0ih.n 0eh.r 0iy
operator 1ah.p 0er 0ey 1er
generator 1eh.n 0er 0ey 1er
alligator 1ae.l 0ih.g 0ey 1er
navigator 1ae.v 0ih.g 0ey 1er
elevator 1eh.l 0ah.v 0ey 1er
decorator 0eh.k 0er 0ey 1er
jacket 1ae.k 0ih.t
racket 1ae.k 0ih.t
faster 1ae.s 0er
master 1ae.s 0er
hamper 1ae.m 0er
camper 1ae.m 0er
above 0ah 1uh.v
glove 1uh.v
people 1iy.p 0ah.l
little 1ih.t 0ah.l
water 1aw.t 0er
woman 1uh.m 0ah.n
women 1ih.m 0ih.n
listen 1ih.s 0ah.n
often 1ah.f 0ah.n
castle 1ae.s 0ah.l
whistle 1ih.s 0ah.l
rhythm 1ih.dh 0ah.m
hour 1aw.r
iron 1ay.r 0ah.n
choir 1ay.r
busy 1ih.z 0iy
pretty 1ih.t 0iy
minute 1ih.n 0ih.t
orange 1or.r 0ih.n
nothing 1uh.th 0ih.n
something 1uh.m 0ih.n
police 0ah 1iy.s
machine 0ah 1iy.n
guitar 0ih 1ar.r
juice 1uw.s
bruise 1uw.z
cruise 1uw.z
move 1uw.v
prove 1uw.v
lose 1uw.z
choose 1uw.z
shoe 1uw
two 1uw
who 1uw
through 1uw
bought 1aw.t
thought 1aw.t
caught 1aw.t
taught 1aw.t
daughter 1aw.t 0er
father 1ah.dh 0er
mother 1uh.dh 0er
brother 1uh.dh 0er
other 1uh.dh 0er
another 0ah 1uh.dh 0er
cover 1uh.v 0er
lover 1uh.v 0er
oven 1uh.v 0ah.n
cousin 1uh.z 0ah.n
double 1uh.b 0ah.l
trouble 1uh.b 0ah.l
country 1uh.n 0iy
young 1uh.ng
touch 1uh.ch
rough 1uh.f
tough 1uh.f
enough 0ih 1uh.f
laugh 1ae.f
heart 1ar.t
heard 1er.d
word 1er.d
work 1er.k
world 1er.l
girl 1er.l
bird 1er.d
early 1er.l 0iy
earth 1er.th
learn 1er.n
burn 1er.n
turn 1er.n
return 0ih 1er.n
person 1er.s 0ah.n
certain 1er.t 0ah.n
curtain 1er.t 0ah.n
mountain 1aw.n 0ah.n
captain 1ae.p 0ah.n
bargain 1ar.g 0ah.n
friend 1eh.n
dead 1eh.d
head 1eh.d
bread 1eh.d
thread 1eh.d
ready 1eh.d 0iy
heavy 1eh.v 0iy
many 1eh.n 0iy
any 1eh.n 0iy
build 1ih.l
built 1ih.l
guilt 1ih.l
answer 1ae.n 0er
island 1ay.l 0ah.n
debt 1eh.t
doubt 1aw.t
climb 1ay.m
bomb 1ah.m
thumb 1uh.m
calm 1ah.m
half 1ae.f
talk 1aw.k
walk 1aw.k
chalk 1aw.k
folk 1ow.k
palm 1ah.m
said 1eh.d
says 1eh.z
been 1ih.n
again 0ah 1eh.n
against 0ah 1eh.n
`.trim();

const SLANT: Record<string, readonly string[]> = {
  ah: ["ae", "aa"],
  ae: ["ah"],
  aa: ["ah"],
  ow: ["ao"],
  ao: ["ow"],
  aw: ["ao"],
  uh: ["ah"],
  iy: ["ih"],
  ih: ["iy"],
  ey: ["eh"],
  eh: ["ey"],
  ar: ["or"],
  or: ["ar"],
  er: ["er"],
};

const DIGRAPHS = ["ch", "sh", "th", "ng", "ck", "ph", "wh", "zh"];

interface EncodedSyllable {
  stress: 0 | 1 | 2;
  family: string;
  coda: string;
}

const EXCEPTIONS = new Map<string, EncodedSyllable[]>();

function loadExceptions(): void {
  if (EXCEPTIONS.size > 0) return;
  for (const line of EXCEPTION_TABLE.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const [word, ...parts] = trimmed.split(/\s+/);
    if (!word || parts.length === 0) continue;
    const syllables: EncodedSyllable[] = [];
    for (const part of parts) {
      const match = /^([012])([a-z]+)(?:\.(.*))?$/.exec(part);
      if (!match) continue;
      const stress = Number(match[1]) as 0 | 1 | 2;
      const family = match[2] ?? "eh";
      const coda = match[3] ?? "";
      syllables.push({ stress, family, coda });
    }
    if (syllables.length > 0) EXCEPTIONS.set(word, syllables);
  }
}

function lettersOnly(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z']/g, "");
}

function phoneticWord(raw: string): string {
  const word = lettersOnly(raw).replace(/'/g, "");
  if (!word) return "";
  if (KEEP_TRAILING_E.has(word)) return word;
  if (/[^aeiouy]e$/.test(word) && !word.endsWith("le")) return word.slice(0, -1);
  return word;
}

function familyOf(nucleus: string): string {
  const x = nucleus.toLowerCase();
  if (/oy|oi/.test(x)) return "oy";
  if (/ay|ai/.test(x)) return "ey";
  if (/ey|ei/.test(x)) return "ey";
  if (/aw|au/.test(x)) return "aw";
  if (/ow|ou/.test(x)) return "aw";
  if (/ee|ea|ie/.test(x)) return "iy";
  if (x === "i") return "ih";
  if (x === "y" || x.endsWith("y")) return "iy";
  if (x.includes("i")) return "ih";
  if (x === "oo") return "uw";
  if (x.includes("u")) return "uh";
  if (x.includes("e")) return "eh";
  if (x.includes("o")) return "ow";
  if (x.includes("a")) return "ah";
  return "eh";
}

export function codaClass(coda: string): string {
  const single: Record<string, string> = { d: "t", g: "k", z: "s", v: "f", b: "p" };
  let rest = coda.toLowerCase();
  if (rest.length === 1) return single[rest] ?? rest;
  let out = "";
  while (rest.length > 0) {
    const digraph = DIGRAPHS.find((item) => rest.startsWith(item));
    if (digraph) {
      out += digraph === "ck" ? "k" : digraph;
      rest = rest.slice(digraph.length);
      continue;
    }
    out += rest[0] ?? "";
    rest = rest.slice(1);
  }
  return out;
}

function familiesClose(left: string, right: string): boolean {
  if (left === right) return true;
  return SLANT[left]?.includes(right) ?? false;
}

function fromException(raw: string): SyllablePart[] | null {
  loadExceptions();
  const key = lettersOnly(raw).replace(/'/g, "");
  const found = EXCEPTIONS.get(key);
  if (!found) return null;
  return found.map((part) => ({
    text: part.family + part.coda,
    nucleus: part.family,
    coda: part.coda,
    family: part.family,
    stress: part.stress,
    rColored: part.coda.startsWith("r") || part.family === "ar" || part.family === "or" || part.family === "er",
  }));
}

function assignStress(parts: SyllablePart[], word: string): SyllablePart[] {
  const next = parts.map((part) => ({ ...part, stress: 0 as 0 | 1 | 2 }));
  if (next.length === 0) return next;
  if (next.length === 1) {
    const only = next[0];
    if (only) only.stress = 1;
    return next;
  }
  const suffixes: Array<[string, number]> = [
    ["ality", 3],
    ["ation", 2],
    ["ator", 2],
    ["ible", 2],
    ["able", 2],
    ["tion", 2],
    ["ity", 3],
    ["ing", 2],
  ];
  for (const [suffix, fromEnd] of suffixes) {
    if (word.endsWith(suffix) && next.length >= fromEnd) {
      const target = next[next.length - fromEnd];
      if (target) target.stress = 1;
      return next;
    }
  }
  const index = next.length === 2 ? 0 : next.length - 2;
  const target = next[index];
  if (target) target.stress = 1;
  return next;
}

function gerund(raw: string, parts: SyllablePart[]): boolean {
  return parts.length > 1 && /in[g']$/.test(raw.toLowerCase().replace(/'/g, ""));
}

export function syllabify(raw: string): SyllablePart[] {
  const exception = fromException(raw);
  if (exception) return exception;
  const cleaned = lettersOnly(raw).replace(/'/g, "");
  const word = phoneticWord(raw);
  if (!word) return [];
  const parts: SyllablePart[] = [];
  const re = /([^aeiouy]*)([aeiouy]+)([^aeiouy]*)/g;
  for (const match of word.matchAll(re)) {
    const nucleus = match[2] ?? "";
    const coda = match[3] ?? "";
    const family = familyOf(nucleus);
    parts.push({
      text: match[0] ?? "",
      nucleus,
      coda,
      family,
      stress: 0,
      rColored: coda.startsWith("r") && (family === "ah" || family === "ow" || family === "eh" || family === "aw" || family === "ae"),
    });
  }
  const stressed = assignStress(parts, cleaned);
  if (gerund(cleaned, stressed)) {
    const last = stressed[stressed.length - 1];
    if (last && (last.coda === "ng" || last.coda === "n" || last.coda === "ngg")) {
      last.coda = "n";
      last.family = last.family === "ih" || last.family === "iy" ? "ih" : last.family;
    }
  }
  return stressed;
}

export function countSyllables(word: string): number {
  const cleaned = word.toLowerCase().replace(/[^a-z']/g, "");
  if (!cleaned) return 0;
  const override = SYLLABLE_OVERRIDES[cleaned] ?? SYLLABLE_OVERRIDES[cleaned.replace(/'/g, "")];
  if (override !== undefined) return override;
  const parts = syllabify(word);
  if (parts.length > 0) return parts.length;
  return 1;
}

export function countPhraseSyllables(phrase: string): number {
  const parts = phrase.split(/[\s-]+/).filter((part) => /[a-z0-9]/i.test(part));
  return parts.reduce((sum, part) => sum + countSyllables(part), 0);
}

function primary(parts: SyllablePart[]): SyllablePart | undefined {
  return parts.find((part) => part.stress === 1) ?? parts.find((part) => part.stress === 2) ?? parts[0];
}

function codaOf(part: SyllablePart | undefined): string {
  if (!part) return "";
  return codaClass(part.coda);
}

export function compareRhyme(a: string, b: string, opts: RhymeOptions = {}): RhymeComparison {
  const lazy = opts.lazy ?? false;
  const minSyllables = opts.minSyllables ?? 1;
  const maxSyllables = opts.maxSyllables ?? 7;
  const left = syllabify(a);
  const right = syllabify(b);
  if (left.length === 0 || right.length === 0) {
    return { score: 0, kind: "none", sharedSyllables: 0 };
  }
  const longest = Math.min(left.length, right.length, maxSyllables);
  if (longest < minSyllables) return { score: 0, kind: "none", sharedSyllables: 0 };

  let best: RhymeComparison = { score: 0, kind: "none", sharedSyllables: 0 };
  for (let size = minSyllables; size <= longest; size += 1) {
    const leftTail = left.slice(-size);
    const rightTail = right.slice(-size);
    let strict = 0;
    for (let index = 0; index < size; index += 1) {
      const leftPart = leftTail[index];
      const rightPart = rightTail[index];
      if (!leftPart || !rightPart) continue;
      if (leftPart.family === rightPart.family && codaOf(leftPart) === codaOf(rightPart)) strict += 1;
    }
    if (strict === size) {
      const score = Math.min(1, 0.86 + size * 0.03);
      if (score >= best.score) best = { score, kind: "perfect", sharedSyllables: size };
    }
  }

  if (lazy && best.kind !== "perfect") {
    const leftStress = primary(left);
    const rightStress = primary(right);
    const stressedRhyme = Boolean(
      leftStress &&
        rightStress &&
        leftStress.rColored &&
        rightStress.rColored &&
        codaOf(leftStress) === codaOf(rightStress) &&
        (leftStress.family === rightStress.family || familiesClose(leftStress.family, rightStress.family)),
    );
    if (stressedRhyme && 0.58 >= best.score) {
      best = { score: 0.58, kind: "slant", sharedSyllables: Math.max(best.sharedSyllables, 1) };
    }
  }

  if (best.kind !== "perfect" && best.score < 0.4) {
    return { score: best.score, kind: "none", sharedSyllables: best.sharedSyllables };
  }
  return best;
}

export function phraseSyllables(phrase: string): SyllablePart[] {
  return phrase
    .toLowerCase()
    .split(/[^a-z']+/)
    .filter((part) => /[a-z]/i.test(part))
    .flatMap((part) => syllabify(part));
}

export function tailsMatch(left: SyllablePart[], right: SyllablePart[], minShared: number): boolean {
  const size = Math.min(left.length, right.length);
  if (size < minShared) return false;
  for (let length = size; length >= minShared; length -= 1) {
    const a = left.slice(-length);
    const b = right.slice(-length);
    const matched = a.every((part, index) => part.family === b[index]?.family && codaOf(part) === codaOf(b[index]));
    if (matched) return true;
  }
  return false;
}

export function findRhymes(
  seed: string,
  bank: readonly string[],
  opts: { lazy: boolean; minSyllables: number; maxSyllables: number; limit: number },
): RhymeHit[] {
  const seedKey = phoneticWord(seed);
  const hits: RhymeHit[] = [];
  for (const word of bank) {
    if (phoneticWord(word) === seedKey) continue;
    const syllables = countSyllables(word);
    if (syllables < opts.minSyllables || syllables > opts.maxSyllables) continue;
    const comparison = compareRhyme(seed, word, opts);
    if (comparison.kind === "none" || comparison.score < 0.45) continue;
    hits.push({ word, score: comparison.score, kind: comparison.kind });
  }
  hits.sort((left, right) => right.score - left.score || left.word.localeCompare(right.word));
  return hits.slice(0, opts.limit);
}

export function exceptionTableBytes(): number {
  return new TextEncoder().encode(EXCEPTION_TABLE).length;
}
