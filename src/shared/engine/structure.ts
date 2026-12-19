import type { SectionRole } from "./types";

export interface StructureSection {
  id: string;
  name: string;
  role: SectionRole;
  bars: number;
  minBars: number;
  maxBars: number;
}

export interface StructureTemplate {
  id: string;
  name: string;
  summary: string;
  sections: StructureSection[];
}

function section(
  id: string,
  name: string,
  role: SectionRole,
  bars: number,
  minBars: number,
  maxBars: number,
): StructureSection {
  return { id, name, role, bars, minBars, maxBars };
}

const STRUCTURES: StructureTemplate[] = [
  {
    id: "hard-trap",
    name: "Hard Trap",
    summary: "Intro, hook, two short verses, hook back around each verse.",
    sections: [
      section("intro", "Intro", "intro", 4, 2, 8),
      section("hook-1", "Hook", "hook", 8, 4, 8),
      section("verse-1", "Verse", "verse", 8, 8, 12),
      section("hook-2", "Hook", "hook", 8, 4, 8),
      section("verse-2", "Verse", "verse", 8, 8, 12),
      section("hook-3", "Hook", "hook", 8, 4, 8),
    ],
  },
  {
    id: "melodic-trap",
    name: "Melodic Trap",
    summary: "Hook first, longer verse, a pre-hook tension bar, then the hook returns.",
    sections: [
      section("hook-1", "Hook", "hook", 8, 4, 8),
      section("verse-1", "Verse", "verse", 12, 12, 16),
      section("pre-hook", "Pre-hook", "pre-hook", 4, 2, 8),
      section("hook-2", "Hook", "hook", 8, 4, 8),
      section("verse-2", "Verse", "verse", 12, 12, 16),
      section("hook-3", "Hook", "hook", 8, 4, 8),
      section("outro", "Outro", "outro", 4, 2, 8),
    ],
  },
  {
    id: "trapsoul",
    name: "Trapsoul",
    summary: "Verse and chorus, a 4-bar bridge, chorus, then a short vocal outro.",
    sections: [
      section("verse-1", "Verse", "verse", 8, 8, 12),
      section("chorus-1", "Chorus", "chorus", 8, 4, 8),
      section("verse-2", "Verse", "verse", 8, 8, 12),
      section("chorus-2", "Chorus", "chorus", 8, 4, 8),
      section("bridge", "Bridge", "bridge", 4, 4, 4),
      section("chorus-3", "Chorus", "chorus", 8, 4, 8),
      section("outro", "Vocal outro", "outro", 4, 2, 8),
    ],
  },
  {
    id: "story-rap",
    name: "Story Rap",
    summary: "Sixteen-bar scenes, a hook between them, and an outro that returns the motif.",
    sections: [
      section("intro", "Intro", "intro", 4, 2, 8),
      section("verse-1", "Verse 1", "verse", 16, 8, 16),
      section("hook-1", "Hook", "hook", 8, 4, 8),
      section("verse-2", "Verse 2", "verse", 16, 8, 16),
      section("hook-2", "Hook", "hook", 8, 4, 8),
      section("outro", "Outro", "outro", 4, 2, 8),
    ],
  },
];

function copy(template: StructureTemplate): StructureTemplate {
  return {
    ...template,
    sections: template.sections.map((sectionItem) => ({ ...sectionItem })),
  };
}

export function listStructures(): StructureTemplate[] {
  return STRUCTURES.map(copy);
}

export function getStructure(id: string): StructureTemplate {
  const found = STRUCTURES.find((template) => template.id === id);
  if (!found) throw new Error(`Unknown structure: ${id}`);
  return copy(found);
}

export function editSectionBars(template: StructureTemplate, sectionId: string, bars: number): StructureTemplate {
  const next = copy(template);
  const target = next.sections.find((sectionItem) => sectionItem.id === sectionId);
  if (!target) return next;
  target.bars = Math.min(target.maxBars, Math.max(target.minBars, Math.round(bars)));
  return next;
}
