import type { SongTemplate } from "./types";

function notation(song: SongTemplate): string {
  return song.sections
    .map((section) => {
      const lines = section.lines
        .map((line) => {
          const flags = [`bar ${line.bar}`, line.flow];
          if (line.switchBefore) flags.push("flow switch");
          if (line.monologue) flags.push("monologue");
          if (line.voice !== "lead") flags.push(line.voice);
          return `[${flags.join(" · ")}] ${line.text}\n    beat 4 ad-lib: ${line.adlib}`;
        })
        .join("\n");
      return `### ${section.name} · ${section.bars} bars\n${lines}`;
    })
    .join("\n\n");
}

export function toMarkdown(song: SongTemplate): string {
  const structure = song.sections
    .map((section) => `- ${section.name} (${section.role}) · ${section.bars} bars`)
    .join("\n");
  const schemes = song.rhymeDiagram.cells
    .filter((cell) => cell.position === "end")
    .map((cell) => `${cell.sectionId} bar ${cell.bar}: ${cell.scheme} (${cell.word})`)
    .join("\n");
  const gate = song.validation.checks
    .map((check) => `- ${check.pass ? "Pass" : "Revise"} · ${check.label}. ${check.detail}`)
    .join("\n");
  return [
    `# ${song.title}`,
    "",
    "## Artist style matched",
    `${song.artistName} — ${song.epithet}. Confidence ${song.confidence}%.`,
    song.intent,
    "",
    "## BPM and key",
    `${song.bpm} BPM · ${song.key}. Progression ${song.production.progressionName}: ${song.production.chords.join(" – ")}.`,
    "",
    "## Structure map",
    structure,
    "",
    "## Lyrics",
    notation(song),
    "",
    "## Rhyme scheme",
    schemes || "No end rhymes mapped.",
    "",
    "## Hook analysis",
    `Repetition ${song.hook.repetitionCount}. Central phrases ${song.hook.centralPhraseCount}. Simplicity ${song.hook.melodicSimplicity}. Directness ${song.hook.emotionalDirectness}. Grid lock ${song.hook.rhythmicLock}.`,
    song.hook.notes.join(" "),
    "",
    "## Production notes",
    `Hats: ${song.production.hatNote}`,
    `808: ${song.production.eightOhEightNote}`,
    `Retune: ${song.production.vocal.retune}`,
    `Reverb: ${song.production.vocal.reverb}`,
    `Delay: ${song.production.vocal.delay}`,
    song.production.vocal.leadVsAdlib,
    "",
    "## Why this works",
    song.whyThisWorks.map((line) => `- ${line}`).join("\n"),
    "",
    "## Live gate",
    gate,
    "",
  ].join("\n");
}

export function toStudioSheet(song: SongTemplate): string {
  const map = song.sections.map((section) => `${section.name} ${section.bars}`).join(" → ");
  const gate = song.validation.checks.map((check) => `${check.pass ? "PASS" : "REVISE"} ${check.label}`).join("\n");
  return [
    "BARSTENCIL SESSION",
    song.title,
    `${song.artistName} · ${song.epithet} · ${song.confidence}%`,
    `${song.bpm} BPM · ${song.key}`,
    map,
    "",
    notation(song),
    "",
    `Hook simplicity ${song.hook.melodicSimplicity} · repeats ${song.hook.repetitionCount}`,
    `808 ${song.production.eightOhEight} · hats ${song.production.hatDensity}`,
    "",
    "Gate",
    gate,
  ].join("\n");
}
