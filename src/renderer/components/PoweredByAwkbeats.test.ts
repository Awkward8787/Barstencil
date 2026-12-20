import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { composeSong } from "../../shared/engine/compose";
import { AWKBEATS_BADGE, AWKBEATS_URL } from "../../shared/brand/awkbeats";
import { App } from "../App";
import { BoothMode } from "./BoothMode";
import { PoweredByAwkbeats } from "./PoweredByAwkbeats";

function html(node: ReturnType<typeof createElement>): string {
  return renderToStaticMarkup(node);
}

describe("Powered by AWKbeats", () => {
  it("renders the logo, credit, and official link in the header pill", () => {
    const markup = html(createElement(PoweredByAwkbeats, { variant: "chrome" }));
    expect(markup).toContain("awkbeats-logo");
    expect(markup).toContain("Powered by");
    expect(markup).toContain("AWKbeats");
    expect(markup).toContain(`href="${AWKBEATS_URL}"`);
    expect(markup).toContain("powered-by");
    expect(markup).not.toContain("is-watermark");
  });

  it("uses a quieter watermark treatment for the booth", () => {
    const markup = html(createElement(PoweredByAwkbeats, { variant: "watermark" }));
    expect(markup).toContain("is-watermark");
    expect(markup).toContain(`href="${AWKBEATS_URL}"`);
    expect(markup).toContain("awkbeats-logo");
  });

  it("places the pill in the studio header", () => {
    const markup = html(createElement(App));
    const header = markup.slice(0, markup.indexOf('class="workspace"'));
    expect(header).toContain("Powered by");
    expect(header).toContain("AWKbeats");
    expect(header).toContain("awkbeats-logo");
    expect(header).toContain(`href="${AWKBEATS_URL}"`);
  });

  it("places the mark at the foot of booth mode", () => {
    const song = composeSong({ title: "Witness", artistId: "kendrick-lamar", seed: 3, now: "2026-01-01T00:00:00.000Z" });
    const markup = html(createElement(BoothMode, { song, onClose: () => undefined, onBpm: () => undefined }));
    expect(markup).toContain("booth-credit");
    expect(markup).toContain("is-watermark");
    expect(markup).toContain("Powered by");
    expect(markup).toContain(`href="${AWKBEATS_URL}"`);
  });

  it("paints the badge with the AWKbeats plate, gold, and purple trim", () => {
    const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
    expect(css).toContain(".powered-by");
    expect(css).toContain(AWKBEATS_BADGE.plate.toLowerCase());
    expect(css).toContain(AWKBEATS_BADGE.name.toLowerCase());
    expect(css).toContain(AWKBEATS_BADGE.kicker.toLowerCase());
    expect(css).toContain(AWKBEATS_BADGE.trim.toLowerCase());
  });
});
