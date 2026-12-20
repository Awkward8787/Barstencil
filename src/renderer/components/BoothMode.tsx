import { useEffect, useMemo, useRef, useState } from "react";
import {
  initialBooth,
  jumpToSection,
  nudgeBpm,
  stepBeat,
  tripletSlots,
  type BoothPosition,
  type BoothSection,
} from "../../shared/engine/booth";
import type { SongTemplate } from "../../shared/engine/types";
import { pocket } from "../audio/pocket";
import { PoweredByAwkbeats } from "./PoweredByAwkbeats";

const SIZES = ["s", "m", "l", "xl"] as const;
type Size = (typeof SIZES)[number];

export function BoothMode({
  song,
  onClose,
  onBpm,
}: {
  song: SongTemplate;
  onClose: () => void;
  onBpm: (bpm: number) => void;
}) {
  const [position, setPosition] = useState<BoothPosition>(initialBooth());
  const [playing, setPlaying] = useState(false);
  const [loopSection, setLoopSection] = useState(false);
  const [backing, setBacking] = useState(true);
  const [size, setSize] = useState<Size>("m");
  const [bpm, setBpm] = useState(song.bpm);
  const rootRef = useRef<HTMLDivElement>(null);
  const bpmRef = useRef(bpm);
  bpmRef.current = bpm;
  const activeRef = useRef<HTMLElement>(null);
  const positionRef = useRef(position);
  positionRef.current = position;

  const sections = useMemo<BoothSection[]>(
    () =>
      song.sections.map((section) => ({
        bars: section.bars,
        flowAt: (bar: number) => section.lines.find((line) => line.bar === bar)?.flow ?? section.lines[0]?.flow ?? "triplet",
      })),
    [song.sections],
  );

  useEffect(() => {
    if (!playing) return;
    const origin = positionRef.current.phase === "done" ? initialBooth() : positionRef.current;
    if (origin !== positionRef.current) setPosition(origin);
    const startedAt = pocket.now();
    let frame = 0;
    const loop = () => {
      const elapsed = pocket.now() - startedAt;
      const steps = Math.floor(elapsed / (60 / bpm));
      let next = origin;
      for (let index = 0; index < steps; index += 1) next = stepBeat(next, sections, loopSection);
      if (next.phase === "done") {
        setPosition(next);
        setPlaying(false);
        return;
      }
      setPosition(next);
      frame = window.requestAnimationFrame(loop);
    };
    frame = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(frame);
  }, [playing, bpm, loopSection, sections]);

  useEffect(() => {
    pocket.setOptions({ bpm });
  }, [bpm]);

  useEffect(() => {
    if (!playing || !backing || position.phase !== "bar") {
      pocket.stop();
      return;
    }
    void pocket.toggle({
      bpm: bpmRef.current,
      density: song.production.hatDensity,
      bass: song.production.eightOhEight,
      key: song.key,
    });
    return () => pocket.stop();
  }, [playing, backing, position.phase, song.production.hatDensity, song.production.eightOhEight, song.key]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusable = () =>
      [...root.querySelectorAll<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter(
        (element) => !element.hasAttribute("disabled"),
      );
    focusable()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === " " && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        setPlaying((value) => {
          if (!value && positionRef.current.phase === "done") setPosition(initialBooth());
          return !value;
        });
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    root.addEventListener("keydown", onKey);
    return () => {
      root.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [onClose]);

  const section = song.sections[position.sectionIndex] ?? song.sections[0];
  const active = section?.lines.find((line) => line.bar === position.bar);
  const flow = active?.flow ?? "triplet";
  const flat = song.sections.flatMap((item, sectionIndex) => item.lines.map((line) => ({ sectionIndex, section: item.name, line })));
  const activeFlat = flat.findIndex((item) => item.sectionIndex === position.sectionIndex && item.line.bar === position.bar);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "center" });
  }, [activeFlat, position.phase]);

  function setTempo(next: number) {
    setBpm(next);
    onBpm(next);
  }

  return (
    <div className="booth" role="dialog" aria-modal="true" aria-label="Teleprompter" ref={rootRef} tabIndex={-1}>
      <header>
        <div className="row">
          <p className="booth-meta">
            {position.phase === "count-in"
              ? `Count-in · ${position.countInBeat}`
              : position.phase === "done"
                ? "End of stencil"
                : `${section?.name ?? "Section"} · Bar ${position.bar} / ${section?.bars ?? 0}`}
          </p>
          <span className="grow" />
          <span className="booth-meta">{bpm} BPM</span>
        </div>
        {position.phase === "count-in" ? <p className="count-in">{position.countInBeat}</p> : null}
        <div className="beat-bar" aria-label="Beat bar">
          {[1, 2, 3, 4].map((beat) => (
            <div
              key={beat}
              className={`beat-pip ${position.phase === "bar" && position.beat === beat ? "on" : ""} ${position.phase === "count-in" && position.countInBeat === beat ? "on" : ""}`}
            >
              {flow === "triplet" && position.phase === "bar" ? (
                <span className="triplet-marks">
                  {Array.from({ length: tripletSlots("triplet") }, (_, index) => (
                    <i key={index} />
                  ))}
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </header>
      <div className="booth-scroll">
        {flat.map((item, index) => {
          const state = position.phase === "bar" ? (index < activeFlat ? "done" : index === activeFlat ? "active" : "next") : "next";
          if (position.phase !== "bar" && item.sectionIndex !== position.sectionIndex) return null;
          if (position.phase === "bar" && (index < activeFlat - 2 || index > activeFlat + 4)) return null;
          return (
            <article
              key={item.line.id}
              ref={state === "active" ? activeRef : undefined}
              className={`booth-line ${state} ${state === "active" ? `size-${size}` : ""}`}
            >
              <div className="booth-meta">
                {item.section} · {item.line.bar}
                {item.line.switchBefore ? <span className="flow-cue">{item.line.flow.toUpperCase()}</span> : null}
                {item.line.adlib ? <span className="adlib-cue">Beat 4 · {item.line.adlib}</span> : null}
              </div>
              <p>{item.line.text}</p>
            </article>
          );
        })}
      </div>
      <footer className="stack">
        <div className="row">
          <button
            type="button"
            className="primary"
            onClick={() =>
              setPlaying((value) => {
                if (!value && position.phase === "done") setPosition(initialBooth());
                return !value;
              })
            }
          >
            {playing ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setPosition(jumpToSection(position.sectionIndex));
            }}
          >
            Restart section
          </button>
          <button type="button" aria-pressed={loopSection} onClick={() => setLoopSection((value) => !value)}>
            {loopSection ? "Loop on" : "Loop section"}
          </button>
          <button type="button" aria-pressed={backing} onClick={() => setBacking((value) => !value)}>
            {backing ? "Backing on" : "Backing off"}
          </button>
          {[-5, -1, 1, 5].map((delta) => (
            <button key={delta} type="button" onClick={() => setTempo(nudgeBpm(bpm, delta))}>
              {delta > 0 ? `+${delta}` : delta}
            </button>
          ))}
          {SIZES.map((option) => (
            <button key={option} type="button" aria-pressed={size === option} onClick={() => setSize(option)}>
              {option.toUpperCase()}
            </button>
          ))}
          <button type="button" onClick={onClose}>
            Exit
          </button>
        </div>
        <div className="row">
          {song.sections.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={index === position.sectionIndex}
              onClick={() => {
                setPlaying(false);
                setPosition(jumpToSection(index));
              }}
            >
              {item.name}
            </button>
          ))}
        </div>
        <div className="booth-credit">
          <PoweredByAwkbeats variant="watermark" />
        </div>
      </footer>
    </div>
  );
}
