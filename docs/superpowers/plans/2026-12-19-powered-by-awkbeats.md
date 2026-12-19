# Powered by AWKbeats Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show an official Powered by AWKbeats credit in the studio header and booth, and open https://awkbeats.com only through a strict Electron external-link check.

**Architecture:** A shared brand module owns the site constant, the https allowlist, and the About-panel copy. The renderer badge imports the staged PNG so Vite emits it. Preload exposes one IPC call; the main process checks the allowlist again before `shell.openExternal`.

**Tech Stack:** Electron 33, React 19, Vite 6, Vitest 3, TypeScript 5.

## Global Constraints

- License stays AGPL-3.0-only.
- Do not commit `dist/`, `release/`, installers, or secrets.
- Do not change `build/icon.*`, notarization, hardened runtime, entitlements, or artist DNA.
- Badge plate `#000000`, kicker `#B8B8B8`, name `#FBBF24`, trim `#7C3AED`.
- External opens accept only `https` on `awkbeats.com` or `www.awkbeats.com`.
- Open the pull request against `main`. Do not merge, tag, or deploy.

---

### Task 1: Brand allowlist and About copy

**Files:**
- Create: `src/shared/brand/awkbeats.test.ts`
- Create: `src/shared/brand/awkbeats.ts`

**Interfaces:**
- Produces: `AWKBEATS_URL`, `isSafeAwkbeatsUrl(value: string): boolean`, `requestAwkbeatsSite(opener?: (url: string) => Promise<boolean>): Promise<boolean>`, `barstencilAboutCredit(version: string)`

- [x] Write failing tests for the allowlist, the fixed site opener, contrast of the badge colors, and About copy.
- [x] Run `npx vitest run src/shared/brand/awkbeats.test.ts` and confirm failure because the module is missing.
- [x] Implement the module.
- [x] Re-run the test and confirm it passes.

### Task 2: Badge and booth mark

**Files:**
- Create: `src/renderer/components/PoweredByAwkbeats.test.ts`
- Create: `src/renderer/components/PoweredByAwkbeats.tsx`
- Modify: `src/renderer/App.tsx`
- Modify: `src/renderer/components/BoothMode.tsx`
- Modify: `src/renderer/styles.css`

**Interfaces:**
- Consumes: `AWKBEATS_URL` and `requestAwkbeatsSite`
- Produces: `PoweredByAwkbeats` with `variant` `"chrome" | "watermark"`

- [x] Write a static-render test that the header pill and booth mark include the logo, both words, and the https href.
- [x] Run that test and confirm it fails.
- [x] Add the component, header placement, booth row, and CSS.
- [x] Re-run the test and confirm it passes.

### Task 3: Electron link and metadata

**Files:**
- Modify: `src/main/preload.ts`
- Modify: `src/main/main.ts`
- Modify: `src/vite-env.d.ts`
- Modify: `package.json`
- Modify: `README.md`

- [x] Expose `links.openExternal` over IPC.
- [x] Validate in the main process, then call `shell.openExternal`.
- [x] Set the About panel from `barstencilAboutCredit`.
- [x] Update homepage, description, author URL, installer copyright, and README.

### Task 4: Verification

- [x] `npm test`
- [x] `npm run typecheck`
- [x] `npm run build`
- [x] Confirm `dist` contains the AWKbeats PNG and the renderer references it.
- [x] Screenshot the running studio header.
