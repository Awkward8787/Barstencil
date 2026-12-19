import type { Dialect } from "./types";

export const CLICHE_PAIRS: Array<[string, string]> = [
  ["fire", "desire"],
  ["night", "light"],
  ["money", "honey"],
  ["pain", "rain"],
  ["heart", "apart"],
  ["time", "mind"],
  ["club", "love"],
];

export const CLICHE_REPLACEMENTS: Record<string, string> = {
  desire: "tire",
  light: "graphite",
  honey: "sunny",
  rain: "drain",
  apart: "rampart",
  mind: "grind",
  love: "glove",
  fire: "wire",
  night: "flight",
  money: "stash",
};

export const ABSTRACT_WORDS = new Set([
  "essence",
  "soul",
  "destiny",
  "universe",
  "journey",
  "ethereal",
  "vibe",
  "energy",
  "passion",
  "fate",
  "void",
  "eternal",
  "emptiness",
]);

export const CONCRETE_WORDS = new Set([
  "truck",
  "bed",
  "grass",
  "porch",
  "phone",
  "glass",
  "receipt",
  "jacket",
  "engine",
  "whiskey",
  "boots",
  "parish",
  "leather",
  "pendant",
  "dashboard",
  "motel",
  "sink",
  "pillow",
  "store",
  "fridge",
  "coupe",
  "pew",
  "coat",
  "stitch",
  "hem",
  "lamp",
  "keys",
  "oil",
  "lobby",
  "ring",
  "text",
  "call",
  "thread",
  "county",
  "witness",
  "court",
  "board",
  "basement",
  "cipher",
  "ledger",
  "alibi",
]);

export const STOP_WORDS = new Set(
  `a an the and or but if to of in on for with at from by as is was were be been being it this that these those i me my you your we us our they them their not no nor so than then too very just into over after before about up down out off again further once here there when where why how all any both each few more most other some such own same s t don now d ll m o re ve y ain aren couldn didn doesn hadn hasn haven isn ma mightn mustn needn shan shouldn wasn weren won wouldn am are do did does have has had will can could should would`.split(
    /\s+/,
  ),
);

export const DIALECT_MARKERS: Record<Exclude<Dialect, "general">, string[]> = {
  gulf: ["parish"],
  bay: ["hella"],
  atlanta: ["slime", "shawty"],
};

export const RHYME_FAMILIES: Record<1 | 2 | 4, string[][]> = {
  1: [
    ["store", "floor"],
    ["coat", "note"],
    ["ring", "string"],
    ["phone", "stone"],
    ["glass", "grass"],
    ["truck", "luck"],
    ["rent", "tent"],
    ["call", "wall"],
  ],
  2: [
    ["garden", "harden"],
    ["jacket", "racket"],
    ["faster", "master"],
    ["hamper", "camper"],
  ],
  4: [
    ["fatality", "mentality"],
    ["ordinary", "visionary"],
    ["operator", "generator"],
    ["alligator", "navigator"],
    ["dedication", "replication"],
  ],
};

export const KENDRICK_INTERNAL_A = ["ability", "stability", "mobility", "nobility", "facility", "hostility"];
export const KENDRICK_INTERNAL_B = ["medication", "dedication", "replication", "implication", "publication"];

export const KENDRICK_END_BY_BAR: Record<number, string> = {
  1: "fatality",
  2: "mentality",
  4: "brutality",
  5: "vitality",
  6: "elevator",
  8: "celebration",
  9: "ordinary",
  10: "visionary",
  12: "operator",
  13: "generator",
  14: "alligator",
  16: "navigator",
};

export const KENDRICK_BREAKS: Record<number, { text: string; monologue: boolean }> = {
  3: { text: "The porch light stayed for the prodigal", monologue: false },
  7: { text: "Samson waited on the county line", monologue: false },
  11: { text: "The porch light was never on", monologue: false },
  15: { text: "I told the room the ledger was the alibi", monologue: true },
};
