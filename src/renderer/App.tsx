import { useEffect, useMemo, useRef, useState } from "react";
import { listArtists, validateArtistDraft, artistFromDraft } from "../shared/engine/artists";
import { constraintPrompt, draftGateMessage, draftLines, placeDraftLines } from "../shared/engine/aiDraft";
import {
  applySongReplacement,
  commitSong,
  composeSong,
  patchLineText,
  resizeSection,
  updateLine,
  withTransport,
} from "../shared/engine/compose";
import { toMarkdown, toStudioSheet } from "../shared/engine/exportSong";
import { importCatalog, type CatalogPattern } from "../shared/engine/catalog";
import { findRhymes } from "../shared/engine/phonetics";
import { lexiconWords } from "../shared/engine/lexicon";
import { listStructures } from "../shared/engine/structure";
import { getTheme, listThemes } from "../shared/engine/themes";
import type { ArtistProfile, FlowPatternId, SongTemplate } from "../shared/engine/types";
import { schemeColor, applyTheme } from "../shared/ui/tokens";
import { emptyLibrary, upsertArtist, upsertSong, deleteArtist, deleteSong, type LibraryData } from "../shared/persistence/library";
import { pocket } from "./audio/pocket";
import { BoothMode } from "./components/BoothMode";
import { Modal } from "./components/Modal";
import { PoweredByAwkbeats } from "./components/PoweredByAwkbeats";
import { loadLibrary, saveLibrary } from "./store";

type View = "studio" | "dna" | "catalog" | "library" | "settings";
type ModalKind =
  | { kind: "compose"; artistId: string }
  | { kind: "delete-song"; id: string }
  | { kind: "delete-artist"; id: string }
  | { kind: "export" }
  | { kind: "builder" }
  | null;

const RHYME_BANK = lexiconWords();

function hashTitle(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function download(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function App() {
  const [library, setLibrary] = useState<LibraryData>(emptyLibrary());
  const [view, setView] = useState<View>("studio");
  const [songId, setSongId] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [status, setStatus] = useState("Library is on this machine.");
  const [warning, setWarning] = useState<string | null>(null);
  const pendingSong = useRef<SongTemplate | null>(null);
  const analysisTimer = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [booth, setBooth] = useState(false);
  const [catalogText, setCatalogText] = useState("");
  const [catalog, setCatalog] = useState<CatalogPattern | null>(null);
  const [rhymeWord, setRhymeWord] = useState("garden");
  const [lazy, setLazy] = useState(true);
  const [selectedArtist, setSelectedArtist] = useState("kendrick-lamar");
  const artists = useMemo(() => [...listArtists(), ...library.artists], [library.artists]);
  const song = library.songs.find((item) => item.id === songId) ?? null;

  useEffect(() => {
    void loadLibrary().then((result) => {
      setLibrary(result.data);
      applyTheme(result.data.settings.theme);
      setSongId(result.data.songs[0]?.id ?? null);
      if (result.warning) setWarning(result.warning);
    });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const meta = event.metaKey || event.ctrlKey;
      const target = event.target instanceof HTMLElement ? event.target.tagName : "";
      if (meta && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (pendingSong.current) flushAnalysis("Library saved on this machine.");
        else void saveLibrary(library).then(() => setStatus("Library saved on this machine."));
      }
      if (meta && event.key.toLowerCase() === "e" && song) {
        event.preventDefault();
        setModal({ kind: "export" });
      }
      if (event.key.toLowerCase() === "t" && !meta && song && !["INPUT", "TEXTAREA", "SELECT"].includes(target)) {
        event.preventDefault();
        setBooth(true);
      }
      if (event.key === " " && song && !booth && !["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target)) {
        event.preventDefault();
        void togglePocket(song);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [library, song, booth]);

  async function commit(next: LibraryData, message: string): Promise<void> {
    setLibrary(next);
    await saveLibrary(next);
    setStatus(message);
  }

  function putSong(nextSong: SongTemplate, message: string): void {
    void commit(upsertSong(library, nextSong), message);
    setSongId(nextSong.id);
    setView("studio");
  }

  function flushAnalysis(message = "Line updated."): void {
    window.clearTimeout(analysisTimer.current);
    const pending = pendingSong.current;
    if (!pending) return;
    pendingSong.current = null;
    const analyzed = commitSong(pending);
    setLibrary((current) => {
      const next = upsertSong(current, analyzed);
      void saveLibrary(next);
      return next;
    });
    setSongId(analyzed.id);
    setStatus(message);
  }

  function previewLine(sectionId: string, lineId: string, text: string): void {
    const base = pendingSong.current ?? library.songs.find((item) => item.id === songId);
    if (!base) return;
    const next = patchLineText(base, sectionId, lineId, text);
    pendingSong.current = next;
    setLibrary((current) => upsertSong(current, next));
    window.clearTimeout(analysisTimer.current);
    analysisTimer.current = window.setTimeout(() => flushAnalysis("Line updated."), 200);
  }

  async function togglePocket(current: SongTemplate): Promise<void> {
    const on = await pocket.toggle({
      bpm: current.bpm,
      density: current.production.hatDensity,
      bass: current.production.eightOhEight,
      key: current.key,
    });
    setPlaying(on);
  }

  const rhymes = findRhymes(rhymeWord, RHYME_BANK, { lazy, minSyllables: 1, maxSyllables: 7, limit: 8 });

  return (
    <div className="shell">
      <a className="skip" href="#stage">
        Skip to stencil
      </a>
      {warning ? (
        <p className="warning-banner" role="status">
          {warning}
        </p>
      ) : null}
      <header className="top">
        <div className="brand">
          <img className="brand-mark" src="./favicon.svg" alt="" width={32} height={32} />
          <div className="brand-copy">
            <strong>BARSTENCIL</strong>
            <span>Songwriting desk</span>
          </div>
        </div>
        <p className="muted grow" role="status">
          {status}
        </p>
        <button type="button" onClick={() => applyAndSave(library.settings.theme === "dark" ? "light" : "dark")}>
          {library.settings.theme === "dark" ? "Light desk" : "Dark desk"}
        </button>
        <PoweredByAwkbeats />
      </header>
      <div className="workspace">
        <nav className="rail" aria-label="Sections">
          {(
            [
              ["studio", "Studio"],
              ["dna", "DNA"],
              ["catalog", "Catalog"],
              ["library", "Library"],
              ["settings", "Settings"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}>
              {label}
            </button>
          ))}
          <button type="button" className="primary" onClick={() => setModal({ kind: "compose", artistId: selectedArtist })}>
            New stencil
          </button>
        </nav>
        <main className="stage" id="stage">
          {view === "studio" && (
            <Studio
              song={song}
              playing={playing}
              onToggle={() => song && void togglePocket(song)}
              onChange={(next, message) => {
                window.clearTimeout(analysisTimer.current);
                pendingSong.current = null;
                putSong(next, message);
              }}
              onLine={(sectionId, lineId, text) => previewLine(sectionId, lineId, text)}
              onFlush={() => flushAnalysis("Line updated.")}
              onExport={() => setModal({ kind: "export" })}
              onDraft={() => void draftHook()}
              onBooth={() => {
                pocket.stop();
                setPlaying(false);
                setBooth(true);
              }}
              canDraft={library.settings.aiProvider !== "none" && library.settings.aiBaseUrl.trim().length > 0}
            />
          )}
          {view === "dna" && (
            <Dna
              artists={artists}
              selectedId={selectedArtist}
              onSelect={setSelectedArtist}
              onCompose={(id) => setModal({ kind: "compose", artistId: id })}
              onCreate={() => setModal({ kind: "builder" })}
              onDelete={(id) => setModal({ kind: "delete-artist", id })}
            />
          )}
          {view === "catalog" && (
            <Catalog
              text={catalogText}
              result={catalog}
              onText={setCatalogText}
              onExtract={() => setCatalog(importCatalog(catalogText))}
            />
          )}
          {view === "library" && (
            <Library
              songs={library.songs}
              activeId={songId}
              onOpen={(id) => {
                setSongId(id);
                setView("studio");
              }}
              onDelete={(id) => setModal({ kind: "delete-song", id })}
            />
          )}
          {view === "settings" && (
            <Settings
              library={library}
              onSave={(next) => {
                applyTheme(next.settings.theme);
                void commit(next, "Settings saved in the local library.");
              }}
            />
          )}
        </main>
        <aside className="meter" aria-label="Inspection">
          {song && view === "studio" && <Meter song={song} onReplace={(issue) => putSong(applySongReplacement(song, issue), "Replacement applied.")} />}
          <section>
            <h2>Rhyme desk</h2>
            <label className="stack">
              Seed word
              <input value={rhymeWord} onChange={(event) => setRhymeWord(event.target.value)} />
            </label>
            <label className="row">
              <input type="checkbox" checked={lazy} onChange={(event) => setLazy(event.target.checked)} />
              Lazy rhyme stretch
            </label>
            <ul>
              {rhymes.map((hit) => (
                <li key={hit.word}>
                  {hit.word} · {hit.kind} · {Math.round(hit.score * 100)}
                </li>
              ))}
              {rhymes.length === 0 && <li>No bank word clears the syllable window.</li>}
            </ul>
          </section>
          <p className="keys">T opens the teleprompter. Space plays. Esc exits the booth.</p>
        </aside>
      </div>
      {modal?.kind === "compose" && (
        <ComposeModal
          artists={artists}
          initialArtistId={modal.artistId}
          onClose={() => setModal(null)}
          onCreate={(title, artistId, themeId, structureId) => {
            const next = composeSong({
              title,
              artistId,
              themeId,
              structureId,
              seed: hashTitle(`${title}:${artistId}:${themeId}:${structureId}`),
              customArtists: library.artists,
            });
            putSong(next, `Stencil “${next.title}” is in the library.`);
            setModal(null);
          }}
        />
      )}
      {modal?.kind === "delete-song" && (
        <Confirm
          title="Delete this stencil?"
          body={`Delete “${library.songs.find((item) => item.id === modal.id)?.title ?? "this stencil"}” from the local library?`}
          confirmLabel="Delete stencil"
          onClose={() => setModal(null)}
          onConfirm={() => {
            const next = deleteSong(library, modal.id);
            if (songId === modal.id) setSongId(next.songs[0]?.id ?? null);
            void commit(next, "Stencil removed from the library.");
            setModal(null);
          }}
        />
      )}
      {modal?.kind === "delete-artist" && (
        <Confirm
          title="Delete this DNA profile?"
          body={`Delete “${library.artists.find((item) => item.id === modal.id)?.name ?? "this profile"}”? Stencils already written keep their snapshot.`}
          confirmLabel="Delete profile"
          onClose={() => setModal(null)}
          onConfirm={() => {
            void commit(deleteArtist(library, modal.id), "Custom DNA removed.");
            setModal(null);
          }}
        />
      )}
      {modal?.kind === "export" && song && (
        <ExportModal song={song} onClose={() => setModal(null)} />
      )}
      {modal?.kind === "builder" && (
        <Builder
          onClose={() => setModal(null)}
          onSave={(artist) => {
            void commit(upsertArtist(library, artist), `Saved DNA for ${artist.name}.`);
            setSelectedArtist(artist.id);
            setModal(null);
          }}
        />
      )}
      {booth && song ? (
        <BoothMode
          song={song}
          onClose={() => {
            setBooth(false);
            setPlaying(false);
          }}
          onBpm={(bpm) => putSong(withTransport(song, bpm, song.key), "Tempo updated.")}
        />
      ) : null}
    </div>
  );

  function applyAndSave(theme: "dark" | "light"): void {
    applyTheme(theme);
    void commit({ ...library, settings: { ...library.settings, theme } }, theme === "dark" ? "Dark desk." : "Light desk.");
  }

  async function draftHook(): Promise<void> {
    if (!song) return;
    const theme = getTheme(song.themeId);
    const prompt = constraintPrompt({
      artistName: song.artistName,
      epithet: song.epithet,
      bars: 4,
      themeLabel: theme.label,
      banned: ["fire/desire", "night/light", "money/honey", "pain/rain"],
    });
    try {
      const lines = await draftLines({
        baseUrl: library.settings.aiBaseUrl,
        model: library.settings.aiModel || "llama3.2",
        apiKey: library.settings.aiApiKey || undefined,
        prompt,
      });
      let next = song;
      const hook = next.sections.find((section) => section.role === "hook" || section.role === "chorus");
      if (!hook) {
        setStatus("This stencil has no hook section to replace.");
        return;
      }
      const placed = placeDraftLines(
        hook.lines.map((line) => line.text),
        lines,
      );
      placed.forEach((text, index) => {
        const line = hook.lines[index];
        if (line && text !== line.text) next = updateLine(next, hook.id, line.id, { text });
      });
      putSong(next, draftGateMessage(next.validation.passed));
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The endpoint did not answer.");
    }
  }
}

function Studio({
  song,
  playing,
  onToggle,
  onChange,
  onLine,
  onFlush,
  onExport,
  onDraft,
  onBooth,
  canDraft,
}: {
  song: SongTemplate | null;
  playing: boolean;
  onToggle: () => void;
  onChange: (song: SongTemplate, message: string) => void;
  onLine: (sectionId: string, lineId: string, text: string) => void;
  onFlush: () => void;
  onExport: () => void;
  onDraft: () => void;
  onBooth: () => void;
  canDraft: boolean;
}) {
  if (!song) {
    return (
      <section>
        <h1>A measured draft</h1>
        <p>Pick an artist DNA profile and Barstencil writes a full stencil: bars, rhyme map, hook scores, and a pocket you can hear. Nothing leaves this machine.</p>
      </section>
    );
  }
  return (
    <article>
      <div className="row">
        <label className="stack grow">
          Title
          <input value={song.title} onChange={(event) => onChange({ ...song, title: event.target.value }, "Title updated.")} />
        </label>
        <label>
          BPM
          <input
            type="number"
            min={60}
            max={200}
            value={song.bpm}
            onChange={(event) => onChange(withTransport(song, Number(event.target.value), song.key), "Tempo updated.")}
          />
        </label>
        <button type="button" className="primary" onClick={onToggle} aria-pressed={playing}>
          {playing ? "Stop pocket" : "Play pocket"}
        </button>
        <button type="button" onClick={onBooth}>
          Teleprompter
        </button>
        <button type="button" onClick={onExport}>
          Export
        </button>
        <button
          type="button"
          onClick={onDraft}
          disabled={!canDraft}
          title={canDraft ? "Draft a hook from the endpoint in Settings" : "Add an endpoint in Settings to draft a hook."}
        >
          Draft hook
        </button>
        {canDraft ? null : <p className="hint">Add an endpoint in Settings to draft a hook.</p>}
      </div>
      <p>
        {song.artistName} · {song.epithet} · {song.confidence}% match · {song.key}
      </p>
      <p>{song.intent}</p>
      <div className="map" aria-label="Structure map">
        {song.sections.map((section) => (
          <button
            key={section.id}
            type="button"
            onClick={() => {
              onFlush();
              document.getElementById(`section-${section.id}`)?.scrollIntoView();
            }}
          >
            {section.name}
            <br />
            {section.bars} bars
          </button>
        ))}
      </div>
      {song.sections.map((section) => (
        <section key={section.id} id={`section-${section.id}`} className="section-block">
          <div className="row">
            <h2>
              {section.name} <span className="badge">{section.bars} bars</span>
            </h2>
            <label>
              Bars
              <input
                type="number"
                min={section.minBars}
                max={section.maxBars}
                value={section.bars}
                onChange={(event) => onChange(resizeSection(song, section.id, Number(event.target.value)), "Bar count updated.")}
              />
            </label>
          </div>
          {section.lines.map((line) => (
            <div key={line.id}>
              <div className="row">
                <span className="mono">Bar {line.bar}</span>
                <div className="flow-switch" role="group" aria-label={`Flow for bar ${line.bar}`}>
                  {(["triplet", "staccato", "melodic"] as const).map((flow) => (
                    <button
                      key={flow}
                      type="button"
                      className={line.flow === flow ? "primary" : ""}
                      aria-pressed={line.flow === flow}
                      onClick={() => onChange(updateLine(song, section.id, line.id, { flow }), "Flow updated.")}
                    >
                      {flow}
                    </button>
                  ))}
                </div>
                {line.switchBefore ? <span className="flag">Flow switch</span> : null}
                {line.monologue ? <span className="flag">Monologue</span> : null}
              </div>
              <div className="line-edit">
                <LyricField
                  text={line.text}
                  label={`${section.name} bar ${line.bar}`}
                  words={song.rhymeDiagram.cells
                    .filter((cell) => cell.sectionId === section.id && cell.bar === line.bar && cell.word.length > 3)
                    .map((cell) => ({ word: cell.word, scheme: cell.scheme }))}
                  onChange={(text) => onLine(section.id, line.id, text)}
                  onBlur={onFlush}
                />
                <label className="adlib">
                  Beat 4 ad-lib
                  <input
                    value={line.adlib}
                    aria-label={`Ad-lib for bar ${line.bar}`}
                    onChange={(event) => onChange(updateLine(song, section.id, line.id, { adlib: event.target.value }), "Ad-lib updated.")}
                  />
                </label>
              </div>
            </div>
          ))}
        </section>
      ))}
      <details>
        <summary>Rhyme scheme</summary>
        <div className="diagram">
          {song.sections.map((section) => (
            <div key={`map-${section.id}`}>
              <h3>{section.name}</h3>
              {section.lines.map((line) => {
                const cells = song.rhymeDiagram.cells.filter((cell) => cell.sectionId === section.id && cell.bar === line.bar);
                return (
                  <div className="bar-row" key={line.id}>
                    <span>{line.bar}</span>
                    {([1, 2, 3, 4] as const).map((beat) => {
                      const cell = cells.find((item) => item.beat === beat);
                      const color = schemeColor(cell?.scheme ?? "·");
                      return (
                        <span key={beat} className="chip" style={{ background: color.bg, color: color.ink }}>
                          {cell ? `${cell.scheme} ${cell.word}` : "·"}
                        </span>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </details>
    </article>
  );
}

function LyricField({
  text,
  label,
  words,
  onChange,
  onBlur,
}: {
  text: string;
  label: string;
  words: Array<{ word: string; scheme: string }>;
  onChange: (text: string) => void;
  onBlur: () => void;
}) {
  const parts = text.split(/(\s+)/);
  return (
    <div className="lyric-field">
      <pre className="lyric-highlight" aria-hidden="true">
        {parts.map((part, index) => {
          const bare = part.toLowerCase().replace(/[^a-z']/g, "");
          const hit = words.find((word) => word.word === bare);
          if (!hit) return <span key={`${part}-${index}`}>{part}</span>;
          const color = schemeColor(hit.scheme);
          return (
            <span key={`${part}-${index}`} className="rhyme-word" style={{ background: color.bg, color: color.ink }}>
              {part}
            </span>
          );
        })}
        {text.endsWith("\n") ? "\n" : null}
      </pre>
      <textarea
        className="lyric"
        rows={2}
        aria-label={label}
        value={text}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
      />
    </div>
  );
}

function Meter({
  song,
  onReplace,
}: {
  song: SongTemplate;
  onReplace: (issue: SongTemplate["lint"][number]) => void;
}) {
  return (
    <>
      <section aria-live="polite">
        <h2>Gate · {song.validation.passed}/6</h2>
        {song.validation.checks.map((check) => (
          <div className="gate" key={check.id}>
            <span title={check.detail}>{check.label}</span>
            <span className={`pill ${check.pass ? "pass" : "revise"}`}>{check.pass ? "Pass" : "Revise"}</span>
          </div>
        ))}
      </section>
      <details>
        <summary>Hook</summary>
        <p>Repetition {song.hook.repetitionCount}</p>
        <p>Simplicity {song.hook.melodicSimplicity}</p>
        <p>
          Directness {song.hook.emotionalDirectness}
          {song.hook.emotionalDirectness === 0 ? " — the hook does not address you or I" : ""}
        </p>
        <p>Grid lock {song.hook.rhythmicLock}</p>
        <p>{song.hook.dualDelivery ? "Sung and rapped contours are both in the hook." : "Hook is using one delivery."}</p>
      </details>
      <details>
        <summary>Why this works</summary>
        <ul>
          {song.whyThisWorks.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </details>
      <details>
        <summary>Production</summary>
        <p>
          {song.production.progressionName}: {song.production.chords.join(" – ")}
        </p>
        <div className="row">
          {song.production.chords.map((chord) => (
            <button key={chord} type="button" onClick={() => void pocket.playChord(chord)}>
              Hear {chord}
            </button>
          ))}
        </div>
        <p>{song.production.hatNote}</p>
        <p>{song.production.eightOhEightNote}</p>
        <p>{song.production.vocal.leadVsAdlib}</p>
      </details>
      <details open>
        <summary>Linter</summary>
        {song.lint.length === 0 && <p>No cliché, dialect, or filler flags.</p>}
        {song.lint.map((issue, index) => (
          <div key={`${issue.code}-${issue.lineIndex ?? "x"}-${index}`} className="card">
            <p>{issue.message}</p>
            {issue.to && (
              <button type="button" onClick={() => onReplace(issue)}>
                Replace with {issue.to}
              </button>
            )}
          </div>
        ))}
      </details>
    </>
  );
}

function Dna({
  artists,
  selectedId,
  onSelect,
  onCompose,
  onCreate,
  onDelete,
}: {
  artists: ArtistProfile[];
  selectedId: string;
  onSelect: (id: string) => void;
  onCompose: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
}) {
  const artist = artists.find((item) => item.id === selectedId) ?? artists[0];
  if (!artist) return null;
  return (
    <section>
      <div className="row">
        <h1>Artist DNA</h1>
        <button type="button" onClick={onCreate}>
          New custom DNA
        </button>
      </div>
      <div className="grid-2">
        <div className="stack">
          {artists.map((item) => (
            <button key={item.id} type="button" aria-current={item.id === artist.id ? "true" : undefined} onClick={() => onSelect(item.id)}>
              {item.name}
              <span className="muted"> · {item.epithet}</span>
            </button>
          ))}
        </div>
        <article className="card">
          <h2>{artist.name}</h2>
          <p>{artist.epithet}</p>
          <p>{artist.summary}</p>
          <p>
            {artist.bpmMin}–{artist.bpmMax} BPM · {artist.defaultFlow} · rhyme {artist.minRhymeSyllables}–{artist.maxRhymeSyllables} syllables
            {artist.lazyRhyme ? " · lazy stretch on" : ""}
          </p>
          <p>Hook: {artist.hookPhrase}</p>
          <p>Vocabulary: {artist.vocabulary.join(", ")}</p>
          <ul>
            {artist.whyPatterns.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <div className="row">
            <button type="button" className="primary" onClick={() => onCompose(artist.id)}>
              Compose from this DNA
            </button>
            {artist.custom && (
              <button type="button" className="danger" onClick={() => onDelete(artist.id)}>
                Delete profile
              </button>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}

function Catalog({
  text,
  result,
  onText,
  onExtract,
}: {
  text: string;
  result: CatalogPattern | null;
  onText: (value: string) => void;
  onExtract: () => void;
}) {
  return (
    <section>
      <h1>Catalog pattern importer</h1>
      <p>Paste reference lyrics. Barstencil counts rhyme density, syllable cadence, and vocabulary on this machine. The text is not uploaded.</p>
      <textarea className="sheet" aria-label="Reference lyrics" value={text} onChange={(event) => onText(event.target.value)} />
      <button type="button" className="primary" onClick={onExtract}>
        Extract pattern
      </button>
      {result && (
        <div className="card">
          <p>Lines {result.lineCount}</p>
          <p>Rhyme density {Math.round(result.rhymeDensity * 100)}%</p>
          <p>
            Cadence mean {result.cadence.mean.toFixed(1)} syllables, about {result.cadence.syllablesPerBeat.toFixed(1)} per beat
          </p>
          <p>Markers: {result.vocabularyMarkers.join(", ") || "none past the common words"}</p>
          <p>
            Dialect hits — gulf {result.dialectHits.gulf.join(", ") || "none"}; bay {result.dialectHits.bay.join(", ") || "none"}; atlanta{" "}
            {result.dialectHits.atlanta.join(", ") || "none"}
          </p>
        </div>
      )}
    </section>
  );
}

function Library({
  songs,
  activeId,
  onOpen,
  onDelete,
}: {
  songs: SongTemplate[];
  activeId: string | null;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <section>
      <h1>Library</h1>
      {songs.length === 0 && <p>No stencils saved on this machine yet.</p>}
      <div className="stack">
        {songs.map((song) => (
          <div className="card row" key={song.id}>
            <button type="button" className="grow" onClick={() => onOpen(song.id)} aria-current={song.id === activeId ? "true" : undefined}>
              {song.title} · {song.artistName} · {song.confidence}%
            </button>
            <button type="button" className="danger" onClick={() => onDelete(song.id)}>
              Delete
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

function Settings({ library, onSave }: { library: LibraryData; onSave: (data: LibraryData) => void }) {
  const [draft, setDraft] = useState(library.settings);
  return (
    <section>
      <h1>Settings</h1>
      <p>Barstencil composes offline. Ollama, or another compatible local model, can draft a hook. Those lines still have to pass the DNA gate. A key stays in the local library file.</p>
      <div className="stack">
        <label className="stack">
          Desk
          <select value={draft.theme} onChange={(event) => setDraft({ ...draft, theme: event.target.value as "dark" | "light" })}>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </label>
        <label className="stack">
          Drafting endpoint
          <select
            value={draft.aiProvider}
            onChange={(event) => setDraft({ ...draft, aiProvider: event.target.value as LibraryData["settings"]["aiProvider"] })}
          >
            <option value="none">Off</option>
            <option value="ollama">Ollama</option>
            <option value="openai-compatible">OpenAI-compatible</option>
          </select>
        </label>
        {draft.aiProvider !== "none" && (
          <>
            <label className="stack">
              Base URL
              <input value={draft.aiBaseUrl} onChange={(event) => setDraft({ ...draft, aiBaseUrl: event.target.value })} />
            </label>
            <label className="stack">
              Model
              <input value={draft.aiModel} onChange={(event) => setDraft({ ...draft, aiModel: event.target.value })} />
            </label>
            <label className="stack">
              API key
              <input type="password" value={draft.aiApiKey} autoComplete="off" onChange={(event) => setDraft({ ...draft, aiApiKey: event.target.value })} />
            </label>
          </>
        )}
        <button type="button" className="primary" onClick={() => onSave({ ...library, settings: draft })}>
          Save settings
        </button>
      </div>
    </section>
  );
}

function ComposeModal({
  artists,
  initialArtistId,
  onClose,
  onCreate,
}: {
  artists: ArtistProfile[];
  initialArtistId: string;
  onClose: () => void;
  onCreate: (title: string, artistId: string, themeId: string, structureId: string) => void;
}) {
  const [title, setTitle] = useState("Untitled stencil");
  const [artistId, setArtistId] = useState(initialArtistId);
  const artist = artists.find((item) => item.id === artistId) ?? artists[0];
  const [themeId, setThemeId] = useState(artist?.themes[0] ?? "street-economy");
  const [structureId, setStructureId] = useState(artist?.structureId ?? "hard-trap");
  return (
    <Modal title="New stencil" onClose={onClose}>
      <div className="stack">
        <label>
          Title
          <input value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label>
          Artist DNA
          <select
            value={artistId}
            onChange={(event) => {
              const next = artists.find((item) => item.id === event.target.value);
              setArtistId(event.target.value);
              if (next) {
                setThemeId(next.themes[0] ?? themeId);
                setStructureId(next.structureId);
              }
            }}
          >
            {artists.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Theme
          <select value={themeId} onChange={(event) => setThemeId(event.target.value)}>
            {listThemes().map((theme) => (
              <option key={theme.id} value={theme.id}>
                {theme.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Structure
          <select value={structureId} onChange={(event) => setStructureId(event.target.value)}>
            {listStructures().map((structure) => (
              <option key={structure.id} value={structure.id}>
                {structure.name}
              </option>
            ))}
          </select>
        </label>
        <div className="row">
          <button type="button" className="primary" onClick={() => onCreate(title.trim() || "Untitled stencil", artistId, themeId, structureId)}>
            Compose stencil
          </button>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </Modal>
  );
}

function Confirm({
  title,
  body,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <p>{body}</p>
      <div className="row">
        <button type="button" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="danger" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

function ExportModal({ song, onClose }: { song: SongTemplate; onClose: () => void }) {
  const [format, setFormat] = useState<"markdown" | "sheet">("markdown");
  const text = format === "markdown" ? toMarkdown(song) : toStudioSheet(song);
  return (
    <Modal title="Export stencil" onClose={onClose}>
      <div className="row">
        <button type="button" aria-pressed={format === "markdown"} onClick={() => setFormat("markdown")}>
          Markdown
        </button>
        <button type="button" aria-pressed={format === "sheet"} onClick={() => setFormat("sheet")}>
          Studio sheet
        </button>
      </div>
      <textarea className="sheet" readOnly value={text} aria-label="Export preview" />
      <div className="row">
        <button
          type="button"
          className="primary"
          onClick={() => download(`${song.title.replace(/[^\w]+/g, "-").toLowerCase() || "stencil"}.${format === "markdown" ? "md" : "txt"}`, text)}
        >
          Download
        </button>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(text);
          }}
        >
          Copy
        </button>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

function Builder({ onClose, onSave }: { onClose: () => void; onSave: (artist: ArtistProfile) => void }) {
  const [name, setName] = useState("");
  const [epithet, setEpithet] = useState("");
  const [summary, setSummary] = useState("");
  const [hookPhrase, setHookPhrase] = useState("");
  const [bpmMin, setBpmMin] = useState(120);
  const [bpmMax, setBpmMax] = useState(140);
  const [minSyl, setMinSyl] = useState(2);
  const [maxSyl, setMaxSyl] = useState(4);
  const [flow, setFlow] = useState<FlowPatternId>("triplet");
  const [dialect, setDialect] = useState<ArtistProfile["dialect"]>("general");
  const [structureId, setStructureId] = useState("hard-trap");
  const [themes, setThemes] = useState<string[]>(["street-economy"]);
  const [vocabulary, setVocabulary] = useState("receipt, porch");
  const [lazyRhyme, setLazyRhyme] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);

  function save(): void {
    const draft = {
      id: `custom-${Date.now().toString(16)}`,
      name,
      epithet,
      summary,
      hookPhrase: hookPhrase || name,
      bpmMin,
      bpmMax,
      minRhymeSyllables: minSyl,
      maxRhymeSyllables: maxSyl,
      defaultFlow: flow,
      dialect,
      structureId,
      themes,
      vocabulary: vocabulary.split(",").map((word) => word.trim()).filter(Boolean),
      lazyRhyme,
      custom: true,
    };
    const check = validateArtistDraft(draft);
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }
    onSave(artistFromDraft(draft));
  }

  return (
    <Modal title="Custom artist DNA" onClose={onClose}>
      <div className="stack">
        {errors.map((error) => (
          <p key={error}>{error}</p>
        ))}
        <label>
          Name
          <input value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          Epithet
          <input value={epithet} onChange={(event) => setEpithet(event.target.value)} />
        </label>
        <label>
          Summary
          <textarea value={summary} onChange={(event) => setSummary(event.target.value)} />
        </label>
        <label>
          Hook phrase
          <input value={hookPhrase} onChange={(event) => setHookPhrase(event.target.value)} />
        </label>
        <div className="grid-2">
          <label>
            BPM min
            <input type="number" value={bpmMin} onChange={(event) => setBpmMin(Number(event.target.value))} />
          </label>
          <label>
            BPM max
            <input type="number" value={bpmMax} onChange={(event) => setBpmMax(Number(event.target.value))} />
          </label>
          <label>
            Rhyme syllables min
            <input type="number" min={1} max={7} value={minSyl} onChange={(event) => setMinSyl(Number(event.target.value))} />
          </label>
          <label>
            Rhyme syllables max
            <input type="number" min={1} max={7} value={maxSyl} onChange={(event) => setMaxSyl(Number(event.target.value))} />
          </label>
        </div>
        <label>
          Flow
          <select value={flow} onChange={(event) => setFlow(event.target.value as FlowPatternId)}>
            <option value="triplet">Triplet</option>
            <option value="staccato">Staccato</option>
            <option value="melodic">Melodic</option>
          </select>
        </label>
        <label>
          Dialect
          <select value={dialect} onChange={(event) => setDialect(event.target.value as ArtistProfile["dialect"])}>
            <option value="general">General</option>
            <option value="gulf">Gulf</option>
            <option value="bay">Bay</option>
            <option value="atlanta">Atlanta</option>
          </select>
        </label>
        <label>
          Structure
          <select value={structureId} onChange={(event) => setStructureId(event.target.value)}>
            {listStructures().map((structure) => (
              <option key={structure.id} value={structure.id}>
                {structure.name}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>Themes</legend>
          {listThemes().map((theme) => (
            <label key={theme.id} className="row">
              <input
                type="checkbox"
                checked={themes.includes(theme.id)}
                onChange={(event) =>
                  setThemes(event.target.checked ? [...themes, theme.id] : themes.filter((id) => id !== theme.id))
                }
              />
              {theme.label}
            </label>
          ))}
        </fieldset>
        <label>
          Vocabulary, comma separated
          <input value={vocabulary} onChange={(event) => setVocabulary(event.target.value)} />
        </label>
        <label className="row">
          <input type="checkbox" checked={lazyRhyme} onChange={(event) => setLazyRhyme(event.target.checked)} />
          Lazy rhyme stretch
        </label>
        <div className="row">
          <button type="button" className="primary" onClick={save}>
            Save DNA
          </button>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </Modal>
  );
}
