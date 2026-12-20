const GLUE =
  /\b(i|i'm|me|my|your|you|we|the|a|an|to|in|on|for|and|then|don't|kept|told|left|hold|held|call|called|waited|stayed|say|read|wore|wear|pour|poured|parked|locked|named|walked|keep|set|count|leave|open|turn|face|miss|lock|flash|cut|fold)\b/i;

export type EndPos = "noun" | "plural" | "place";

export interface ScaffoldFrame {
  text: string;
  poses: readonly EndPos[];
}

const NOUNISH: readonly EndPos[] = ["noun", "plural", "place"];

const VERSE: Record<string, readonly string[]> = {
  "kendrick-lamar": [
    "I told the county witness we carried the {image} toward the {end}",
    "The ledger on the pew still names the {image} and the {end}",
    "I walked the witness stand and faced the {image} before the {end}",
    "I count the prodigal miles back past the {image} to the {end}",
    "Samson waited with the {image} beside the {end}",
    "I read the psalm over the {image} and I kept the {end}",
    "The county line held the {image} next to the {end}",
    "I set the {image} on the stand and I faced the {end}",
    "A witness wrote the {image} down under the {end}",
    "I leave the porch light near the {image} and the {end}",
    "The school board kept the {image} locked with the {end}",
    "I name the {image} for the record and the {end}",
  ],
  future: [
    "I lock the new keys in the motel with the {image} for the {end}",
    "The dashboard glow stays on beside the {image} and the {end}",
    "I count the loose change and I leave the {image} at the {end}",
    "I set the spare key down under the {image} and the {end}",
    "The leased coupe idles by the {image} near the {end}",
    "I keep the lobby quiet with the {image} and the {end}",
    "Fresh oil stains the {image} on the way to the {end}",
    "I park the night and I pocket the {image} with the {end}",
    "The front desk holds the {image} next to the {end}",
    "I dim the dashboard over the {image} and the {end}",
    "A spare key waits with the {image} under the {end}",
    "I leave the motel sink and the {image} by the {end}",
  ],
  migos: [
    "I cut the raw hem and I count the {image} with the {end}",
    "I flash the leather coat and I call the {image} the {end}",
    "We stack the loose stitch and we hold the {image} and the {end}",
    "I wear the silver pendant and I face the {image} at the {end}",
    "The archive coat drags the {image} toward the {end}",
    "I offset the chain and I show the {image} and the {end}",
    "Three voices tag the {image} then we hit the {end}",
    "I spin the pendant over the {image} and the {end}",
    "We fold the leather and we leave the {image} at the {end}",
    "I check the stitch on the {image} beside the {end}",
    "The hemline catches the {image} above the {end}",
    "I call the coat back with the {image} and the {end}",
  ],
  "bryson-tiller": [
    "Don't call the locked phone when I miss the {image} and the {end}",
    "I read the unread text and I hold the {image} at the {end}",
    "Your jacket stays folded beside the {image} and the {end}",
    "I leave the hotel sink and I face the {image} in the {end}",
    "A late reply sits on the {image} near the {end}",
    "I keep the half truth with the {image} and the {end}",
    "Don't reach for the {image} when I already have the {end}",
    "The locked screen shows the {image} above the {end}",
    "I set your jacket on the {image} beside the {end}",
    "I wait by the sink with the {image} and the {end}",
    "One unread line names the {image} and the {end}",
    "I turn the phone down on the {image} at the {end}",
  ],
  "ne-yo": [
    "Say it plain before I reach the {image} and the {end}",
    "I say it plain and I set the jacket by the {image} and the {end}",
    "The locked phone waits while I count the {image} and the {end}",
    "I keep the late reply and I sing the {image} to the {end}",
    "Say it plain over the {image} before the {end}",
    "I put the melody on the {image} and the {end}",
    "Plain as the {image} sitting next to the {end}",
    "I leave the harmony on the {image} and the {end}",
    "Say it plain, then I pocket the {image} and the {end}",
    "I say it plain on the {image} and the {end}",
    "I stack the reply with the {image} near the {end}",
    "Plain speech carries the {image} into the {end}",
  ],
  usher: [
    "I kept the room and I hold the cold pillow at the {image} and the {end}",
    "I kept the room while the missed call hits the {image} and the {end}",
    "The boxed ring stays in the drawer by the {image} and the {end}",
    "I say the regret and I leave the {image} at the {end}",
    "The room I kept still has the {image} and the {end}",
    "I speak the apology over the {image} and the {end}",
    "A missed call fades on the {image} near the {end}",
    "I keep the cold pillow with the {image} and the {end}",
    "The old thread hangs off the {image} and the {end}",
    "I walk the same room past the {image} to the {end}",
    "Regret sits on the {image} beside the {end}",
    "I leave the light low on the {image} and the {end}",
  ],
  "hurricane-wisdom-currensy": [
    "I leave the parish porch and I count the {image} and the {end}",
    "The cut grass sticks to the porch lamp and the {image} and the {end}",
    "I keep the folded receipt from the parish and the {image} and the {end}",
    "I set the truck bed straight beside the {image} and the {end}",
    "Parish dust covers the {image} and the {end}",
    "I name the block and the {image} before the {end}",
    "The porch lamp finds the {image} and the {end}",
    "Cut grass stains the {image} out by the {end}",
    "I hold the parish receipt with the {image} and the {end}",
    "A slow car passes the {image} near the {end}",
    "I stay on the porch with the {image} and the {end}",
    "The parish night keeps the {image} and the {end}",
  ],
  "larry-june": [
    "I pour the whiskey slow in the truck and the {image} and the {end}",
    "The work boots dry on the step by the {image} and the {end}",
    "I take the slow pour and I park the {image} at the {end}",
    "Cut grass stains the truck bed near the {image} and the {end}",
    "Whiskey glass sweats on the {image} beside the {end}",
    "I knock the dust off the boots and the {image} and the {end}",
    "The truck idles by the {image} and the {end}",
    "I keep the pour honest over the {image} and the {end}",
    "Work boots wait with the {image} near the {end}",
    "I wipe the dash and the {image} before the {end}",
    "A clean room follows the truck and the {image} and the {end}",
    "I set the bottle by the {image} and the {end}",
  ],
  huncho: [
    "I wear the dyed leather and I call the {image} the {end}",
    "The silver pendant hits the hem at the {image} and the {end}",
    "I leave the archive coat and I face the {image} at the {end}",
    "A loose stitch shows on the leather at the {image} and the {end}",
    "The silhouette breaks on the {image} and the {end}",
    "I keep one pendant on the {image} near the {end}",
    "Dyed leather creases at the {image} and the {end}",
    "I turn the hem and I show the {image} and the {end}",
    "A quiet silhouette holds the {image} and the {end}",
    "I button the coat over the {image} and the {end}",
    "The pendant swings past the {image} to the {end}",
    "I stand in the leather with the {image} and the {end}",
  ],
  "primo-rice": [
    "I keep the folded receipt and I face the {image} and the {end}",
    "The cipher in the basement names the {image} and the {end}",
    "I count the pawn slip and I hold the {image} at the {end}",
    "I read the ledger twice before the {image} and the {end}",
    "Basement dust covers the {image} and the {end}",
    "I stack the receipts on the {image} near the {end}",
    "The cipher repeats on the {image} and the {end}",
    "I check the pawn slip and the {image} and the {end}",
    "A long cadence carries the {image} to the {end}",
    "I leave the ledger open on the {image} and the {end}",
    "Ordinary paper holds the {image} and the {end}",
    "I tap the count on the {image} before the {end}",
  ],
};

const ROLE: Record<string, readonly string[]> = {
  intro: [
    "I open the room and I set the {image} by the {end}",
    "The first light in the hall finds the {image} and the {end}",
    "I count to four and I enter with the {image} and the {end}",
    "I clear the desk and I place the {image} near the {end}",
    "A door clicks and I clock the {image} and the {end}",
    "I warm the room around the {image} and the {end}",
    "The first light hits the {image} then the {end}",
    "I step in slow with the {image} and the {end}",
    "Nothing on the desk but the {image} and the {end}",
    "I check the lock and the {image} and the {end}",
    "The hall is quiet around the {image} and the {end}",
    "I set my keys on the {image} beside the {end}",
  ],
  "pre-hook": [
    "I hold the breath and I lean on the {image} and the {end}",
    "The pocket tightens before the {image} and the {end}",
    "I step into the groove at the {image} and the {end}",
    "One held breath lands on the {image} and the {end}",
    "I pull the line taut around the {image} and the {end}",
    "The snare waits under the {image} and the {end}",
    "I lean forward with the {image} toward the {end}",
    "Tension sits on the {image} and the {end}",
    "I count the pickup to the {image} and the {end}",
    "The room narrows around the {image} and the {end}",
    "I save the hit for the {image} and the {end}",
    "Almost there, with the {image} and the {end}",
  ],
  bridge: [
    "I turn the melody and I face the {image} and the {end}",
    "I say the part I skipped at the {image} and the {end}",
    "The harmony bends and I hold the {image} and the {end}",
    "A new color falls on the {image} and the {end}",
    "I change the step under the {image} and the {end}",
    "The middle stretch keeps the {image} and the {end}",
    "I look back at the {image} and the {end}",
    "One different road holds the {image} and the {end}",
    "I drop the harmony on the {image} and the {end}",
    "This turn names the {image} and the {end}",
    "I keep it short on the {image} and the {end}",
    "Then I return to the {image} and the {end}",
  ],
  outro: [
    "I close the book and I leave the {image} and the {end}",
    "The last light fades and I keep the {image} and the {end}",
    "I walk out slow and I count the {image} and the {end}",
    "Nothing else to add after the {image} and the {end}",
    "I let the room keep the {image} and the {end}",
    "The last light holds the {image} and the {end}",
    "I pocket the last of the {image} and the {end}",
    "A quiet exit takes the {image} and the {end}",
    "I leave the door on the {image} and the {end}",
    "The final bit of night keeps the {image} and the {end}",
    "I nod once at the {image} and the {end}",
    "Then the room goes still around the {image} and the {end}",
  ],
  verse: [
    "I keep the folded receipt and I face the {image} and the {end}",
    "I read the jacket label and I hold the {image} and the {end}",
    "I set the spare key down beside the {image} and the {end}",
    "I count the loose change and I leave the {image} at the {end}",
    "The room keeps the {image} next to the {end}",
    "I walk the block with the {image} and the {end}",
    "A light stays on the {image} and the {end}",
    "I check the lock on the {image} and the {end}",
    "Your name is on the {image} and the {end}",
    "I set it down by the {image} and the {end}",
    "The night keeps the {image} and the {end}",
    "I carry the {image} over to the {end}",
  ],
};

const OUTRO: Record<string, readonly string[]> = {
  "kendrick-lamar": [
    "I leave the porch light on after the {image} and the {end}",
    "The porch light stays for the witness and the {image} and the {end}",
    "I close the ledger on the {image} and the {end}",
    "The county night keeps the {image} and the {end}",
    "I walk off with the porch light and the {image} and the {end}",
    "A witness remains with the {image} and the {end}",
    "I let the pew hold the {image} and the {end}",
    "The story ends on the {image} and the {end}",
    "I keep the porch light for the {image} and the {end}",
    "Nothing follows the witness but the {image} and the {end}",
    "I shut the book on the {image} and the {end}",
    "The last witness takes the {image} and the {end}",
  ],
  usher: [
    "I kept the room and I closed the {image} and the {end}",
    "I kept the room while the song finds the {image} and the {end}",
    "The room I kept still holds the {image} and the {end}",
    "I leave the pillow in the room with the {image} and the {end}",
    "Kept the room, and I leave the {image} and the {end}",
    "The apology stays in the room with the {image} and the {end}",
    "I turn the lock on the room and the {image} and the {end}",
    "One last look at the room, the {image}, and the {end}",
    "I kept the room for the {image} and the {end}",
    "The light in that room finds the {image} and the {end}",
    "I step out of the room with the {image} and the {end}",
    "Still the room, still the {image}, still the {end}",
  ],
  "hurricane-wisdom-currensy": [
    "The porch lamp stays on in the parish for the {image} and the {end}",
    "I leave the parish with the porch lamp, the {image}, and the {end}",
    "Cut grass settles by the lamp and the {image} and the {end}",
    "The parish night keeps the {image} and the {end}",
    "I kill the porch lamp after the {image} and the {end}",
    "A truck rolls off and leaves the {image} and the {end}",
    "The lamp hums over the {image} and the {end}",
    "I stay one more minute with the {image} and the {end}",
    "Parish quiet covers the {image} and the {end}",
    "I lock the gate on the {image} and the {end}",
    "The porch holds the lamp, the {image}, and the {end}",
    "Then the parish goes dark around the {image} and the {end}",
  ],
};

function framesFor(artistId: string, role: string): readonly string[] {
  if (role === "outro" && OUTRO[artistId]) return OUTRO[artistId] ?? ROLE.outro ?? [];
  if (role === "verse" && VERSE[artistId]) return VERSE[artistId] ?? ROLE.verse ?? [];
  return ROLE[role] ?? ROLE.verse ?? [];
}

export function frameBank(artistId: string, role: string): ScaffoldFrame[] {
  return framesFor(artistId, role).map((text) => ({ text, poses: NOUNISH }));
}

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

export function buildScaffold(input: {
  artistId: string;
  role: string;
  bar: number;
  endWord: string;
  image?: string;
  sectionIndex?: number;
  seed?: number;
}): string {
  const frames = framesFor(input.artistId, input.role);
  const bank = frames.length > 0 ? frames : ["I keep the {image} and I face the {end}"];
  const offset = (input.seed ?? 0) + (input.sectionIndex ?? 0) * 5;
  const index = (offset + Math.max(1, input.bar) - 1) % bank.length;
  const frame = bank[index] ?? bank[0] ?? "I keep the {image} and I face the {end}";
  const image = input.image?.trim() || "room";
  return capitalize(frame.replaceAll("{image}", image).replaceAll("{end}", input.endWord));
}
