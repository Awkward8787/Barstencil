import { describe, expect, it } from "vitest";
import { compareRhyme, countPhraseSyllables, countSyllables, findRhymes, syllabify } from "./phonetics";

describe("countSyllables", () => {
  it("counts everyday songwriting words", () => {
    expect(countSyllables("garden")).toBe(2);
    expect(countSyllables("harvest")).toBe(2);
    expect(countSyllables("martian")).toBe(2);
    expect(countSyllables("jordans")).toBe(2);
    expect(countSyllables("fire")).toBe(1);
    expect(countSyllables("desire")).toBe(2);
    expect(countSyllables("honey")).toBe(2);
    expect(countSyllables("money")).toBe(2);
    expect(countSyllables("beautiful")).toBe(3);
    expect(countSyllables("anniversary")).toBe(5);
    expect(countSyllables("imagination")).toBe(5);
    expect(countSyllables("fatality")).toBe(4);
    expect(countSyllables("mentality")).toBe(4);
    expect(countSyllables("create")).toBe(2);
    expect(countSyllables("table")).toBe(2);
  });

  it("treats short tokens and empties as a single syllable or zero", () => {
    expect(countSyllables("a")).toBe(1);
    expect(countSyllables("I")).toBe(1);
    expect(countSyllables("")).toBe(0);
    expect(countSyllables("...")).toBe(0);
  });

  it("sums a phrase and ignores punctuation", () => {
    expect(countPhraseSyllables("porch light stays")).toBe(3);
    expect(countPhraseSyllables("Don't call, when you're lonely.")).toBe(
      countSyllables("Don't") +
        countSyllables("call") +
        countSyllables("when") +
        countSyllables("you're") +
        countSyllables("lonely"),
    );
  });
});

describe("compareRhyme", () => {
  it("hears perfect rhymes on the shared tail", () => {
    const pair = compareRhyme("garden", "harden");
    expect(pair.kind).toBe("perfect");
    expect(pair.score).toBeGreaterThanOrEqual(0.85);

    const money = compareRhyme("money", "honey");
    expect(money.kind).toBe("perfect");
    expect(money.score).toBeGreaterThanOrEqual(0.85);

    const multi = compareRhyme("fatality", "mentality", { minSyllables: 3, maxSyllables: 5 });
    expect(multi.kind).toBe("perfect");
    expect(multi.sharedSyllables).toBeGreaterThanOrEqual(3);
  });

  it("stretches lazy rhymes that start together and then drift", () => {
    const chain = ["martian", "jordans", "garden", "harvest"];
    for (let i = 0; i < chain.length; i += 1) {
      for (let j = i + 1; j < chain.length; j += 1) {
        const left = chain[i];
        const right = chain[j];
        if (!left || !right) throw new Error("chain index");
        const score = compareRhyme(left, right, { lazy: true }).score;
        expect(score).toBeGreaterThanOrEqual(0.45);
      }
    }
    expect(compareRhyme("martian", "computer", { lazy: true }).score).toBeLessThan(0.35);
    expect(compareRhyme("martian", "harvest", { lazy: false }).kind).not.toBe("perfect");
  });

  it("rejects a short word when the window asks for three or more syllables", () => {
    const rejected = compareRhyme("garden", "harden", { minSyllables: 3 });
    expect(rejected.kind).toBe("none");
    expect(rejected.score).toBe(0);
  });

  it("ignores case and trailing punctuation", () => {
    expect(compareRhyme("Garden,", "HARDEN!").kind).toBe("perfect");
  });
});

describe("findRhymes", () => {
  it("returns syllable-bounded rhymes and drops unrelated words", () => {
    const found = findRhymes("mentality", ["fatality", "brutality", "garden", "computer", "vitality"], {
      lazy: false,
      minSyllables: 3,
      maxSyllables: 7,
      limit: 5,
    });
    const words = found.map((item) => item.word);
    expect(words).toContain("fatality");
    expect(words).toContain("brutality");
    expect(words).toContain("vitality");
    expect(words).not.toContain("garden");
    expect(words).not.toContain("computer");
    expect(found[0]?.score).toBeGreaterThanOrEqual(found[1]?.score ?? 0);
  });
});

describe("syllabify", () => {
  it("splits a word into vowel-led parts", () => {
    expect(syllabify("garden")).toHaveLength(2);
    expect(syllabify("fatality").length).toBeGreaterThanOrEqual(3);
    expect(syllabify("")).toEqual([]);
  });

  it("marks stress and keeps confused vowels apart", () => {
    expect(syllabify("garden").some((part) => part.stress === 1 || part.stress === 2)).toBe(true);
    expect(compareRhyme("bit", "beat").kind).not.toBe("perfect");
    expect(compareRhyme("good", "food").kind).not.toBe("perfect");
    expect(compareRhyme("home", "come").kind).not.toBe("perfect");
    expect(compareRhyme("bit", "beat").score).toBeLessThan(0.85);
  });

  it("counts every as two sung syllables and hears g-dropping", () => {
    expect(countSyllables("every")).toBe(2);
    expect(compareRhyme("walking", "walkin'").kind).toBe("perfect");
  });
});

describe("rhyme desk honesty", () => {
  it("does not treat loose r-color as a rhyme for love", () => {
    const hits = findRhymes("love", ["alligator", "coat", "elevator", "floor", "glove", "dove", "shove"], {
      lazy: true,
      minSyllables: 1,
      maxSyllables: 7,
      limit: 8,
    });
    const words = hits.map((hit) => hit.word);
    expect(words).not.toContain("alligator");
    expect(words).not.toContain("coat");
    expect(words).not.toContain("elevator");
    expect(words).not.toContain("floor");
    expect(words).toContain("glove");
    expect(words).toContain("dove");
  });

  it("returns real rhymes for money, pain, receipt, and dough", () => {
    const money = findRhymes("money", ["honey", "funny", "sunny", "garden", "floor"], {
      lazy: false,
      minSyllables: 1,
      maxSyllables: 4,
      limit: 8,
    }).map((hit) => hit.word);
    expect(money).toEqual(expect.arrayContaining(["honey", "funny", "sunny"]));
    const pain = findRhymes("pain", ["rain", "lane", "gain", "coat"], {
      lazy: false,
      minSyllables: 1,
      maxSyllables: 3,
      limit: 8,
    }).map((hit) => hit.word);
    expect(pain).toEqual(expect.arrayContaining(["rain", "lane", "gain"]));
    const receipt = findRhymes("receipt", ["deceit", "elite", "seat", "garden"], {
      lazy: false,
      minSyllables: 1,
      maxSyllables: 4,
      limit: 8,
    }).map((hit) => hit.word);
    expect(receipt).toEqual(expect.arrayContaining(["deceit", "elite", "seat"]));
    const dough = findRhymes("dough", ["flow", "slow", "though", "coat", "floor"], {
      lazy: false,
      minSyllables: 1,
      maxSyllables: 3,
      limit: 8,
    }).map((hit) => hit.word);
    expect(dough).toEqual(expect.arrayContaining(["flow", "slow", "though"]));
    expect(dough).not.toContain("floor");
  });
});
