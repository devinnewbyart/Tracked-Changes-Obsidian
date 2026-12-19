# Tracked Changes — Obsidian plugin

Tracked Changes records compact, timestamped edits for selected Markdown notes and recursive folder selections. Each source note receives its own append-only Markdown change log, and the history viewer reconstructs the complete document at any recorded timestamp without storing a full snapshot per entry.

**Author:** [Devin Newby](https://github.com/devinnewbyart)  
**Release:** 1.1.4  
**License:** MIT

Release 1.1.4 fixes highlight-color updates for existing and newly opened Changes views. The three selected colors now apply directly to each view immediately, including popout windows, and persist across restarts. The `tracked-changes` plugin ID, existing history associations, and Obsidian 1.7.2 minimum version remain unchanged.

For detailed GitHub release and Obsidian Community submission steps, see [PUBLISHING.md](./PUBLISHING.md). Third-party licensing is documented in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

## Tracking behavior

The configured defaults are the values selected for this implementation:

- **Inactivity grouping:** 10 seconds.
- **Maximum group duration:** 30 seconds while editing continuously.
- **Minimum change size:** 5 inserted plus deleted characters, counted cumulatively across the pending group.
- An idle group below 5 characters remains pending. It is committed when later edits bring it above the threshold, when the note/leaf changes, when history is opened, when tracking settings change, when tracking stops, or when **Flush all pending changes** runs.
- The entry timestamp is the last captured edit time in that group. Offline changes reconciled at startup use the file modification time.

All three values can be changed in the plugin settings. Changing them first flushes pending groups so that old and new grouping rules are not mixed.

## Ready-to-install package

1. Extract `tracked-changes-plugin.zip`.
2. Copy the extracted `tracked-changes` folder into `<your-vault>/.obsidian/plugins/`.
3. The destination must contain `main.js`, `manifest.json`, and `styles.css` directly inside `.obsidian/plugins/tracked-changes/`.
4. Restart Obsidian or reload plugins, open **Settings → Community plugins**, and enable **Tracked Changes**.
5. Open **Settings → Tracked Changes** to select notes and folders.

No build step or additional runtime dependency is needed for the ready-to-install package. The diff library is bundled into `main.js`.

## Build from source

Requirements: Node.js 22.13 or newer recommended (Node.js 20.19+ is also supported) and npm.

```sh
npm install
npm run build
```

`npm run build` performs a TypeScript check and writes the bundled `main.js`. For development with automatic rebuilds:

```sh
npm run dev
```

Run the official Obsidian lint checks and automated tests:

```sh
npm run lint
npm test
```

The manifest requires Obsidian 1.7.2 or newer. Exact resolved dependency versions are in `package-lock.json`.

## Using the plugin

### Select notes and folders

Open **Settings → Tracked Changes → Notes and folders**.

- Select a note checkbox to track only that note.
- Select a folder to include all Markdown notes beneath it, including nested subfolders and notes created there later.
- A checked folder is fully selected, a dash indicates partial selection, and an empty checkbox is not selected.
- Click a checked or partial folder to deselect that subtree. Deselect individual notes or nested folders to create exclusions.
- Selecting a folder again clears exclusions beneath it. Selecting a deeper folder overrides a broader folder exclusion.
- Deselecting a folder stops tracking all currently enrolled notes in that subtree, including individually enrolled notes; existing logs are retained.

You can also right-click a Markdown note, use the ribbon icon, or run commands to track the active note, stop tracking it, flush pending edits, and open history.

### Moves and renames

- Once enrolled, a note keeps the same history ID and log association when renamed or moved, including moves outside every selected folder.
- Default log filenames follow source renames while preserving their ID suffix, for example `Chapter--a1b2c3d4.md`. The log’s H1 title is updated without changing earlier entries. Existing mismatched default names are reconciled at startup, and filename collisions are handled without overwriting another file.
- A manually customized log filename is preserved rather than automatically renamed with its source. Rename or move logs only inside Obsidian while the plugin is enabled so the stored path can follow them.
- Folder rules determine automatic enrollment of new or previously untracked notes; they do not silently unenroll an existing note that moves away.
- A source moved into a protected change-log folder is the exception: tracking stops to prevent recursive log processing.
- Deleted sources and stopped notes retain their records and logs. If a note is later created at the same path after deletion, automatic folder enrollment treats it as a new history rather than silently merging unrelated content.

### Read a change log

Logs are created under **Tracked Changes** by default. Each entry contains:

- A human-readable local timestamp with seconds and timezone offset.
- The source path at that change.
- Inserted/deleted character totals and operation count.
- A `tracked-change` JSON block containing the exact compact replacements needed for reconstruction.

The plugin only appends entries with Obsidian’s `Vault.append`; it does not rewrite earlier entries during normal tracking. Removing tracking never deletes a log.

The storage setting can migrate logs to another vault-relative folder. Destination files are copied and validated before associations are updated. Current, former, and manually renamed log paths are protected from tracking.

The red **Delete** button beside a record asks for confirmation first. Confirmed deletion removes the record, baseline, and pending history state, deselects the source, and moves the history note to trash using the user’s Obsidian deletion preference. The source note itself is not changed. An exclusion prevents a selected parent folder from immediately recreating the deleted history.

### Cross-note pastes

All edits continue to be tracked. A detected cross-note paste is committed as its own timestamped entry in the destination note’s existing log, never a separate history file. The entry includes the source note when known, its detection method, and optional `paste` metadata in the JSON block. Existing entries without this metadata remain compatible.

Source detection uses two signals:

1. A recent copy selection from an enrolled note, captured through editor or document selection events.
2. An exact-content fallback that searches only currently enrolled source notes’ in-memory contents.

The current destination note and all unselected vault notes are excluded. Multiple exact matches are labeled ambiguous rather than assigned to a guessed source. A paste below the configured length receives ordinary insertion highlighting instead.

The minimum match length defaults to **40 characters** and accepts whole numbers of **20 or greater**, with no arbitrary maximum. Values below 20 are not allowed because short fragments could produce many accidental matches. Higher values reduce sensitivity; they never disable ordinary paste tracking.

### Highlight colors

**Settings → Tracked Changes → Highlight colors** provides separate color pickers for insertion, deletion, and cross-note paste highlighting. Changes apply immediately to open Changes views, including popout windows, and persist across restarts. Newly opened views apply the saved colors when they render.

### View historical context

Use **Open history for active note**, the ribbon icon, a note’s context menu, or **Open history** beside a record in settings.

- Choose any timestamp from the drop-down or use **Older/Newer**.
- **After change** shows the entire reconstructed document after that entry with insertions highlighted.
- **Before change** shows the entire preceding document with removed text highlighted.
- **Inline changes** shows removed text with strikethrough and inserted text highlighted in full-document context.
- Detected cross-note pastes use their own color and include source attribution; an **Open source note** button appears when the attributed source still exists.
- **Source** opens the current note if it still exists; **Change log** opens the append-only Markdown log.
- **Copy text** copies the currently displayed reconstruction. Select **Before change** first to copy the complete earlier version for restoration; document text is also selectable for manual copying.

Opening history first flushes that note’s pending group. The viewer is a read-only textual reconstruction, not an editable Markdown preview.

## Storage and recovery model

For each source note, the plugin stores:

1. One baseline in Obsidian’s plugin `data.json` when tracking begins (or when a missing active log requires a safe rebase).
2. Only compact edit operations in the append-only log after that.
3. At most one pending compact operation set per note while a group is being assembled.

No complete document snapshot is stored for each entry. To reconstruct timestamp N, the viewer starts with the baseline and applies entries 1 through N in order, validating offsets and removed text at every step.

The public editor event supplies the current editor text but not a global before/after transaction for every possible vault modification. The plugin therefore combines immediate `editor-change` capture with `vault.modify` fallback reads, content comparisons, per-note serialized work queues, and duplicate-entry IDs. Pending operations—not pending full-document snapshots—are persisted shortly after capture. Normal plugin unload and note/leaf transitions also trigger a flush.

## Manual verification checklist

Use a disposable test vault first.

1. **Folder recursion and exclusions**
   - Create `Parent/A.md`, `Parent/Sub/B.md`, and `Parent/Sub/Deep/C.md`.
   - Select `Parent`; all three should receive logs under `Tracked Changes`.
   - Deselect `Sub` and confirm its subtree stops tracking. Reselect it, then deselect only `B.md`; new edits to `A.md` and `C.md` should still log.
   - Create a new note in `Parent`; it should enroll automatically. A new note under an excluded subfolder should not.
   - Expand and collapse folders and change several checkboxes. Only one Vault contents tree should remain visible.

2. **Grouping and append-only logs**
   - In a tracked note, type more than 5 characters with pauses shorter than 10 seconds, then stop.
   - After about 10 seconds, one entry should appear at the end of that note’s log.
   - Edit again and confirm the earlier heading and JSON block remain unchanged.
   - Type continuously for more than 30 seconds; a group should commit even without a 10-second pause.
   - Make an edit below 5 characters and observe the pending behavior described above.

3. **Timestamps and exact change data**
   - Confirm each entry shows local date, time to seconds, timezone offset, source path, and exact inserted/removed text in its JSON block.

4. **Historical reconstruction and highlighting**
   - Create at least three entries at different locations in a note.
   - Open history and step through every timestamp. Compare Before/After modes with the edits made.
   - Verify that the complete document is present and only the selected entry is highlighted.
   - Select and copy part of the document manually. Then choose **Before change** and use **Copy text**; pasting into another editor should produce the complete earlier version.

5. **Restart persistence**
   - Make a tracked edit, wait for its entry, and restart Obsidian.
   - Confirm the selection tree, source/log association, and reconstructed timestamps remain.
   - Make another edit and restart before the 10-second delay; recovery should commit an eligible pending group or retain a below-threshold pending group for a later flush.

6. **Protected log folder**
   - Edit a log manually. No source-note history should record that edit.
   - Select the vault root and confirm no files under `Tracked Changes` become tracked sources.

7. **Rename and move behavior**
   - Rename a tracked source and confirm its default log filename and H1 title follow while the record ID suffix stays unchanged. The open History logs section should show the new source name without requiring **Refresh tree**.
   - Move the source into an unselected folder and add another edit. It must append to the associated log, and history must show the new source path for the new entry.
   - Give a log a custom filename, rename its source again, and confirm the custom log name is preserved.
   - Create two same-named notes in different folders and confirm log renaming never overwrites another log.
   - Move an untracked note into a selected folder; it should enroll automatically.

8. **Deleted source**
   - Delete a tracked source after committing an edit.
   - Open its retained history from settings or the command palette and reconstruct earlier timestamps.
   - Confirm the log remains intact.

9. **Settings and migration**
   - Change a grouping slider and confirm pending entries flush before the new value applies.
   - Change all three highlight colors and confirm they persist after reload.
   - Migrate `Tracked Changes` to another folder, restart Obsidian, and add an edit. It should append to the migrated log without tracking either old or new log folders.

10. **Confirmed history deletion**
    - Click a red **Delete** button and cancel; nothing should change.
    - Click it again and confirm. The record should disappear, the log should move to trash according to the user’s deletion preference, the source should remain intact, and its tree checkbox should clear.
    - If the source belongs to a selected folder, restart Obsidian and confirm the history is not recreated automatically.

11. **Cross-note paste detection**
    - Track two notes, copy a paragraph longer than 40 characters from the first, and paste it into the second.
    - The destination’s existing log should receive a dedicated cross-note paste entry with source attribution, and the Changes window should use the third highlight color.
    - Repeat with an untracked source note and with a pasted block shorter than the configured minimum; both should receive ordinary insertion highlighting.
    - Duplicate the paragraph in two tracked sources and verify that exact-content fallback reports an ambiguous source rather than guessing.
    - Check that ordinary edits before and after the paste remain separate from the paste entry.

## Limitations and failure behavior

- **Edits made while Obsidian or the plugin is not running:** only the final on-disk state remains available. At startup, the plugin records one catch-up diff against its recovered state using the file modification time; it cannot recover intermediate edits that were never observed.
- **Abrupt crashes:** operations already captured are normally recoverable from plugin data, but an edit not yet delivered by Obsidian, or one still inside the short persistence queue during a process crash, can be lost. Normal reload/unload performs a best-effort flush; Obsidian does not guarantee completion of asynchronous plugin writes during shutdown.
- **Missing or manually damaged logs:** reconstruction requires the original baseline and an intact operation chain. Invalid records cause the plugin to fail closed rather than invent content. If an active note’s log is missing at initialization, the plugin starts a new baseline from the current source and warns that earlier entries cannot be recovered. Restore damaged logs from a backup when possible.
- **Deleted plugin data:** log files alone do not contain the baseline, so deleting `.obsidian/plugins/tracked-changes/data.json` can prevent reconstruction. Keep both plugin data and logs in backups.
- **Deleted sources:** the viewer still works if the baseline and log are intact, but the Source button is unavailable.
- **Large or heavily rewritten documents:** a large replacement necessarily stores large inserted/removed text. Character diffing has a one-second safety timeout; timeout produces a coarser but still valid replacement.
- **Cross-note paste attribution is inference:** clipboard contents do not prove which application or note supplied them. Recent selection context is preferred, but exact matching can still classify external text that happens to match a tracked note. Cut/copy sources may be missed if neither selection context nor current exact content is available.
- **Log renames while the plugin is not running:** renaming or moving a log outside Obsidian’s watched events can look like a deleted log at startup. Rename logs only while the plugin is enabled.
- **Concurrent devices:** the plugin does not provide a merge protocol for simultaneous edits to the same note/log on multiple devices. Use normal sync conflict handling and backups.
- Only Markdown notes are tracked. The history viewer is read-only and does not render embedded media or Markdown formatting.

## Source layout

- `main.ts` — vault events, grouping, persistence, enrollment, moves, migration, and commands.
- `diff.ts` — compact operation generation and validated application.
- `log.ts` — append-entry serialization, parsing, timestamps, and reconstruction.
- `history-view.ts` — timestamp navigation and highlighted full-document viewer.
- `settings.ts` — recursive tri-state selection tree and settings.
- `types.ts` — persisted schemas and shared types.
- `styles.css` — settings tree and history-view styling.
- `manifest.json`, `versions.json`, `package.json`, `package-lock.json`, `tsconfig.json`, `esbuild.config.mjs`, `eslint.config.mjs` — plugin, build, and lint configuration.
- `tests/` — automated diff and log/reconstruction tests.
