# Barstencil

Barstencil is a local-first songwriting desk for Mac and Windows. It keeps ten artist style profiles, builds a bar-counted stencil from that DNA, and checks the draft while you edit it. Audio, rhyme scoring, and the project library run on your machine. An optional Ollama or OpenAI-compatible endpoint can draft a hook; the DNA gate still has to pass.

Powered by [AWKbeats](https://awkbeats.com).

## What you get

- Artist style DNA for Kendrick Lamar, Future, Migos, Bryson Tiller, Ne-Yo, Usher, Hurricane Wisdom & Curren$y, Larry June, Huncho, and Primo Rice, plus custom profiles
- Multi-syllable rhyme scoring, lazy (slant) rhymes, a triplet / staccato / melodic flow grid, and a beat-4 ad-lib lane
- Hook scores, theme imagery, four editable structures, and a live anti-cliché linter with one-click replacements
- BPM, key, chord, 808, and hi-hat notes, plus a Web Audio metronome, hat/808 pocket, and chord auditioner
- A six-point gate, unlimited local songs, and Markdown or studio-sheet export
- A catalog importer that measures rhyme density, syllable cadence, and vocabulary from pasted lyrics

## Local development

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```

`npm run dev` starts the Vite renderer and Electron. The library is stored in Electron `userData` (`barstencil-library.json`). In a browser session it falls back to `localStorage`.

Installer builds, used by CI:

```bash
npm run dist:mac
npm run dist:win
```

## Credit

Powered by [AWKbeats](https://awkbeats.com).

## License

Barstencil is licensed under the GNU Affero General Public License v3.0 only. See [LICENSE](LICENSE). The `package.json` field is `AGPL-3.0-only`.

If you modify Barstencil and run that modified version as a network service, the AGPL requires you to offer the corresponding source to users who interact with it. The desktop app does not phone home.
