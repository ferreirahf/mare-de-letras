# Maré de Letras · Developer handover

This is the source of the game, currently v1.1.1. It started from the v1.1.0 snapshot of commit 35db1173947b2a7352647bf25a933938a67f9f64, with the former app/ and app/dist/ folders moved to the repository root. Start by running the existing tests. The owner wants to continue development in Claude. Preserve the existing European Portuguese experience, offline play and previously saved puzzles. No new feature or deployment is pending in this handover.

## Run locally

From the repository root, use Python 3 and a current Node.js release (tested with Node 24). The game needs no npm install, build, API key, account service or external dictionary at runtime.

```sh
node test.cjs
node interaction.cjs
node persistence.cjs
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ on that computer. For an iPhone, serve the runtime files listed below over HTTPS. Opening the HTML directly or using a plain HTTP LAN address will not provide the service worker environment. For local editing, disable the service worker cache in a separate development profile or increment the release cache name. Avoid clearing the player's production storage.

## Source map

Edit the game files at the repository root directly. They are the hand-written source and there is no build step. The deployable static site is index.html, sw.js and the files in the sw.js cache list. The remaining files (tests, build.py, dictionary inputs, artwork, .openai and documentation) are not needed at runtime.

- index.html and style.css define the Portuguese interface, touch layout and menu.
- engine.js generates a deterministic crossword from the decimal level string and dictionary data. Level 1 uses AMOR, RAMO, MAR and ARO. The generator accepts large levels via BigInt. The wheel grows from four to nine letters. The word target reaches 13 beyond level 300. Difficulty eventually plateaus and puzzles can repeat.
- game.js implements swipe selection, backtracking, hints, shuffle, sound, confetti, level jumps, saves, version display and update checks. A diamond reveals exactly one unknown square. Completed words at intersections count automatically.
- storage-worker.js writes alternating mare-0.json and mare-1.json files in origin-private storage. game.js mirrors the snapshot in localStorage under mare.snapshot and migrates older mare1: entries. Highest valid revision wins. The app requests persistent storage subject to browser policy.
- sw.js preloads the game for offline use. app.webmanifest, icon.svg and both PNG icons are included. Original background PNGs are in artwork. The deployed images are costa.webp and wide.webp.
- .openai/hosting.json records the existing private site identity for reference. It contains no deployment credentials. Exclude it from any new host's public directory.

## Protect existing players

A save holds the level, rack, opened coordinates and sound preference. It does not contain the full grid. Changing the generator, word order or group order can invalidate existing puzzles. Before changing these, version the puzzle data and plan migration or retain the old generator for started levels. Preserve accents and cedillas. Keep saves independent of the service worker cache name.

The game is served by GitHub Pages from the repository root at https://ferreirahf.github.io/mare-de-letras/ , so every push to main is a release. An earlier private site may still hold saves. An installation at a different origin cannot automatically access existing iPhone saves. Before moving hosts, consider adding export and import on the original site. This archive contains no personal game saves, credentials or Git history.

## Rebuild the dictionary only when needed

The ready-to-use JSON files are included. From the repository root, run `python3 -X utf8 build.py` to regenerate lexico.json and grupos.json in place. The original inputs are included. Check the diff before adopting changes.

- pt_PT.dic and pt_PT.aff come from https://github.com/LibreOffice/dictionaries/tree/master/pt_PT . See README_pt_PT.txt (Latin-1), autores.txt and GPL.txt. The filtered list uses GPL v2. The script reads headwords directly without expanding affixes.
- freq is the original Portuguese frequency file from https://github.com/hermitdave/FrequencyWords/blob/master/content/2018/pt/pt_50k.txt by Hermit Dave, derived from OpenSubtitles. It filters and ranks candidates. The frequency data and adapted group index use CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/ . Keep the notices when redistributing.
- The shipped list has 10,171 entries. Groups contain integer indices into that exact list. This is a filtered game vocabulary, not a complete dictionary.

## Release and verification

1. Bump VERSION in game.js and the matching mare- version in sw.js together for every release. Add new runtime files to the service worker cache list. Deploy the runtime files as one release with the service worker served as JavaScript and revalidated.
2. Run the three Node tests. They check 1,000 puzzles, simulated gestures, hints, saves, navigation, cached routes, update events and recovery from an interrupted write. These simulations do not verify Safari.
3. On a real iPhone, add the HTTPS page to the Home Screen, launch online and check the menu for the version, offline readiness and storage status. Solve a word, use a hint, shuffle, then relaunch in airplane mode. Confirm the level, letters and rack survive. Finish a puzzle and check confetti and advancement.
4. Reconnect and verify an update from the previous release on the same origin. Check launch, resume and return to connectivity. Make sure a swipe remains uninterrupted and saved progress survives. Physical iPhone testing is still outstanding.

SHA256SUMS covers the v1.1.1 files. Regenerate it with each release. Run `sha256sum -c SHA256SUMS` from the repository root before editing to verify them. The original handover checksums are in the first commit.
