const GLUE =
  /\b(i|i'm|me|my|your|you|we|the|a|an|to|in|on|for|and|then|don't|kept|told|left|hold|held|call|called|waited|stayed|say|read|wore|wear|pour|poured|parked|locked|named|walked|keep|set|count|leave|open|turn|face|miss|lock|flash|cut|fold)\b/i;

const VERSE: Record<string, readonly string[]> = {
  "kendrick-lamar": [
    "I told the county witness we carried the {end}",
    "The ledger on the pew still names the {end}",
    "I walked the witness stand and faced the {end}",
    "I count the prodigal miles back to the {end}",
  ],
  future: [
    "I lock the new keys in the motel for the {end}",
    "The dashboard glow stays on beside the {end}",
    "I count the loose change and I leave the {end}",
    "I set the spare key down under the {end}",
  ],
  migos: [
    "I cut the raw hem and I count the {end}",
    "I flash the leather coat and I call the {end}",
    "We stack the loose stitch and we hold the {end}",
    "I wear the silver pendant and I face the {end}",
  ],
  "bryson-tiller": [
    "Don't call the locked phone when I miss the {end}",
    "I read the unread text and I hold the {end}",
    "Your jacket stays folded beside the {end}",
    "I leave the hotel sink and I face the {end}",
  ],
  "ne-yo": [
    "Say it plain before I reach the {end}",
    "I say it plain and I set the jacket by the {end}",
    "The locked phone waits while I count the {end}",
    "I keep the late reply and I sing the {end}",
  ],
  usher: [
    "I kept the room and I hold the cold pillow at the {end}",
    "I kept the room while the missed call hits the {end}",
    "The boxed ring stays in the drawer by the {end}",
    "I say the regret and I leave the {end}",
  ],
  "hurricane-wisdom-currensy": [
    "I leave the parish porch and I count the {end}",
    "The cut grass sticks to the porch lamp and the {end}",
    "I keep the folded receipt from the parish and the {end}",
    "I set the truck bed straight beside the {end}",
  ],
  "larry-june": [
    "I pour the whiskey slow in the truck and the {end}",
    "The work boots dry on the step by the {end}",
    "I take the slow pour and I park the {end}",
    "Cut grass stains the truck bed near the {end}",
  ],
  huncho: [
    "I wear the dyed leather and I call the {end}",
    "The silver pendant hits the hem at the {end}",
    "I leave the archive coat and I face the {end}",
    "A loose stitch shows on the leather at the {end}",
  ],
  "primo-rice": [
    "I keep the folded receipt and I face the {end}",
    "The cipher in the basement names the {end}",
    "I count the pawn slip and I hold the {end}",
    "I read the ledger twice before the {end}",
  ],
};

const ROLE: Record<string, readonly string[]> = {
  intro: [
    "I open the room and I set the {end}",
    "The first light in the hall finds the {end}",
    "I count four beats and I enter the {end}",
    "I clear the desk and I place the {end}",
  ],
  "pre-hook": [
    "I hold the breath and I lean on the {end}",
    "The bar pulls tight before the {end}",
    "I step into the pocket at the {end}",
    "One bar of tension lands on the {end}",
  ],
  bridge: [
    "I turn the melody and I face the {end}",
    "Four bars only, then I leave the {end}",
    "I say the part I skipped at the {end}",
    "The harmony bends and I hold the {end}",
  ],
  outro: [
    "I close the book and I leave the {end}",
    "The last bar fades and I keep the {end}",
    "I walk out slow and I count the {end}",
    "Nothing else to add after the {end}",
  ],
  verse: [
    "I keep the folded receipt and I face the {end}",
    "I read the jacket label and I hold the {end}",
    "I set the spare key down beside the {end}",
    "I count the loose change and I leave the {end}",
  ],
};

const OUTRO: Record<string, readonly string[]> = {
  "kendrick-lamar": [
    "I leave the porch light on after the {end}",
    "The porch light stays for the witness and the {end}",
  ],
  usher: ["I kept the room and I closed the {end}", "I kept the room while the song finds the {end}"],
  "hurricane-wisdom-currensy": ["The porch lamp stays on in the parish for the {end}"],
};

export function isTokenSoup(line: string): boolean {
  const words = line.toLowerCase().match(/[a-z']+/g) ?? [];
  if (words.length < 4) return true;
  if (words.some((word, index) => index > 0 && word === words[index - 1])) return true;
  if (!GLUE.test(line)) return true;
  const unique = new Set(words);
  if (unique.size < Math.ceil(words.length * 0.6)) return true;
  return false;
}

function capitalize(sentence: string): string {
  const clean = sentence.replace(/\s+/g, " ").trim();
  if (!clean) return clean;
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function buildScaffold(input: { artistId: string; role: string; bar: number; endWord: string }): string {
  const bank =
    input.role === "outro" && OUTRO[input.artistId]
      ? OUTRO[input.artistId]
      : input.role === "verse" && VERSE[input.artistId]
        ? VERSE[input.artistId]
        : (ROLE[input.role] ?? ROLE.verse);
  const frames = bank ?? ROLE.verse ?? ["I keep the line and I face the {end}"];
  const frame = frames[(input.bar - 1) % frames.length] ?? "I keep the line and I face the {end}";
  return capitalize(frame.replaceAll("{end}", input.endWord));
}
