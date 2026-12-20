# Powered by AWKbeats branding

## Goal

Credit AWKbeats inside Barstencil with the staged logo, a studio chrome badge, a booth watermark, and matching app metadata. The existing black / gold / white desk, stencil B icon, artist DNA, modules, validation gate, teleprompter, universal Mac build, and notarization stay as they are.

## Brand facts

- Name: AWKbeats
- Site: `https://awkbeats.com`
- Plate: `#000000` (logo field; also `#050505` in the brand palette)
- Trim: `#7C3AED`
- Name color on the plate: `#FBBF24`
- Kicker color on the plate: `#B8B8B8`
- Logo: `src/renderer/assets/awkbeats-logo.png` (256×256)

## Placement

The persistent header is the studio chrome. Barstencil stays on the left. The status line keeps the flexible middle. The theme control stays. The credit is a right-aligned pill after that control, so it does not sit in the rail or on the lyric stage.

Booth Mode gets a separate right-aligned mark under the transport. It is the bottom corner of the teleprompter and does not cover lyrics or the transport buttons. Booth colors stay hardcoded to the black studio, independent of the light desk.

## Behavior

Both marks are links to `https://awkbeats.com`. In Electron, the click is handled in the main process with `shell.openExternal`. The renderer cannot pass an arbitrary URL through. The main process accepts only `https` URLs whose host is `awkbeats.com` or `www.awkbeats.com`, with no userinfo and no port other than 443. Any other scheme or host is refused. A user-driven navigation to that same host is sent outside the window; other external navigations are cancelled so the desk does not leave the app.

Without the preload bridge (a plain browser session), the anchor’s own `https` href is left to the browser.

## Metadata

- `package.json` `homepage` is `https://awkbeats.com`
- `description` ends with `Powered by AWKbeats (https://awkbeats.com)`
- Author remains Awkward8787, with that site as the author URL
- `app.setAboutPanelOptions` uses the same credit, site, and the running app version
- README states the same credit and links the site
- Installer `copyright` repeats the credit line
- The About panel does not replace `build/icon.*`

## Out of scope

No palette migration to AWKbeats purple as a primary studio color. No change to artist profiles, composition, the gate, export, signing, or entitlements.
