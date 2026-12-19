import {
	FuzzySuggestModal,
	MarkdownView,
	Modal,
	Notice,
	Plugin,
	TFile,
	TFolder,
	normalizePath,
	type TAbstractFile,
} from "obsidian";
import { computeChangeOps, applyChangeOps } from "./diff";
import { TrackedChangesHistoryView } from "./history-view";
import { logHeader, parseLog, reconstructLatest, serializeEntry } from "./log";
import { TrackedChangesSettingTab } from "./settings";
import {
	changedCharacterCount,
	DATA_VERSION,
	DEFAULT_DATA,
	isPathInside,
	resolveAutoEnrollment,
	VIEW_TYPE_TRACKED_CHANGES,
	type ChangeEntry,
	type HighlightColorKey,
	type NoteRuntime,
	type PendingChange,
	type PasteOrigin,
	type PluginData,
	type TrackedRecord,
} from "./types";

type GroupingKey = "debounceSeconds" | "maxGroupSeconds" | "minChangedCharacters";

function uniqueId(): string {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
	return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function nowIso(): string {
	return new Date().toISOString();
}

function replacePathPrefix(path: string, oldPrefix: string, newPrefix: string): string {
	if (!isPathInside(path, oldPrefix)) return path;
	if (oldPrefix === "/" || oldPrefix === "") return newPrefix === "/" ? path : `${newPrefix}/${path}`;
	return newPrefix === "/" ? path.slice(oldPrefix.length + 1) : `${newPrefix}${path.slice(oldPrefix.length)}`;
}

function parentPath(path: string): string {
	const index = path.lastIndexOf("/");
	return index < 0 ? "" : path.slice(0, index);
}

function fileName(path: string): string {
	return path.slice(path.lastIndexOf("/") + 1);
}

function safeLogBase(sourcePath: string): string {
	const extensionless = fileName(sourcePath).replace(/\.md$/i, "");
	return (extensionless.replace(/[\\/#^[\]|:<>"?*]/g, "-").replace(/[. ]+$/g, "").slice(0, 80) || "note").trim();
}

function hasRecordIdSuffix(path: string, id: string): boolean {
	const name = fileName(path).toLowerCase();
	return name.endsWith(`--${id.slice(0, 8).toLowerCase()}.md`) || name.endsWith(`--${id.toLowerCase()}.md`);
}

function validColor(value: unknown, fallback: string): string {
	return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : fallback;
}

export default class TrackedChangesPlugin extends Plugin {
	data: PluginData = structuredClone(DEFAULT_DATA);
	private runtimes = new Map<string, NoteRuntime>();
	private pathIndex = new Map<string, string>();
	private queues = new Map<string, Promise<void>>();
	private saveChain: Promise<void> = Promise.resolve();
	private persistTimer: number | null = null;
	private transientLogPaths = new Set<string>();
	private expectedLogRenames = new Map<string, string>();
	private recentCopy: { sourceRecordId: string; text: string; at: number } | null = null;
	private ready = false;
	private unloading = false;
	private settingsTab: TrackedChangesSettingTab | null = null;

	async onload(): Promise<void> {
		await this.loadPluginData();
		this.applyHighlightColors();
		this.register(() => this.removeHighlightColors());
		this.registerView(VIEW_TYPE_TRACKED_CHANGES, (leaf) => new TrackedChangesHistoryView(leaf, this));
		this.settingsTab = new TrackedChangesSettingTab(this.app, this);
		this.addSettingTab(this.settingsTab);
		this.register(() => {
			this.settingsTab = null;
		});

		this.addRibbonIcon("history", "Open tracked-change history", () => void this.openActiveOrChooseHistory());
		this.addCommand({ id: "track-active-note", name: "Track active note", callback: () => void this.trackActiveNote() });
		this.addCommand({ id: "untrack-active-note", name: "Stop tracking active note", callback: () => void this.untrackActiveNote() });
		this.addCommand({
			id: "open-active-history",
			name: "Open history for active note",
			callback: () => void this.openActiveHistory(),
		});
		this.addCommand({ id: "choose-history", name: "Choose a change history to open", callback: () => this.openHistoryPicker() });
		this.addCommand({
			id: "flush-pending",
			name: "Flush all pending changes",
			callback: () => void this.flushAllPending(true).then(() => new Notice("Tracked Changes: pending changes flushed.")),
		});

		this.registerEvent(
			this.app.workspace.on("editor-change", (editor, info) => {
				const file = info.file;
				if (file && this.ready && !this.unloading) this.captureEditorContent(file, editor.getValue());
			}),
		);
		this.registerDomEvent(activeDocument, "copy", (event: ClipboardEvent) => {
			if (!this.ready || this.unloading) return;
			const file = this.app.workspace.getActiveFile();
			if (!file) return;
			const id = this.pathIndex.get(file.path);
			if (!id) return;
			const view = this.app.workspace.getActiveViewOfType(MarkdownView);
			const text = (
				view?.editor.getSelection() ||
				window.getSelection()?.toString() ||
				event.clipboardData?.getData("text/plain") ||
				""
			).trim();
			if (text) this.recentCopy = { sourceRecordId: id, text, at: Date.now() };
		});
		this.registerEvent(
			this.app.workspace.on("editor-paste", (event, _editor, info) => {
				if (event.defaultPrevented) return;
				if (!this.ready || this.unloading || !info.file) return;
				const text = event.clipboardData?.getData("text/plain") ?? "";
				// Observe only: Obsidian must still perform the paste, so do not call preventDefault().
				this.handlePotentialCrossNotePaste(info.file, text);
			}),
		);
		this.registerEvent(
			this.app.vault.on("modify", (file) => {
				if (file instanceof TFile && this.ready && !this.unloading) void this.captureFromVault(file);
			}),
		);
		this.registerEvent(
			this.app.vault.on("create", (file) => {
				if (file instanceof TFile && this.ready && !this.unloading) void this.onFileCreated(file);
			}),
		);
		this.registerEvent(
			this.app.vault.on("delete", (file) => {
				if (this.ready && !this.unloading) void this.onPathDeleted(file);
			}),
		);
		this.registerEvent(
			this.app.vault.on("rename", (file, oldPath) => {
				if (this.ready && !this.unloading) void this.onPathRenamed(file, oldPath);
			}),
		);
		this.registerEvent(
			this.app.workspace.on("file-menu", (menu, file) => {
				if (!(file instanceof TFile) || file.extension.toLowerCase() !== "md" || this.isLogPath(file.path)) return;
				menu.addItem((item) => {
					const enrolled = this.isEnrolledPath(file.path);
					item.setTitle(enrolled ? "Stop tracking changes" : "Track changes")
						.setIcon(enrolled ? "x" : "history")
						.onClick(() => void (enrolled ? this.untrackNote(file.path) : this.trackNote(file.path)));
				});
				if (this.isEnrolledPath(file.path)) {
					menu.addItem((item) => item.setTitle("Open tracked-change history").setIcon("history").onClick(() => void this.openActiveOrRecord(file)));
				}
			}),
		);
		this.registerEvent(
			this.app.workspace.on("active-leaf-change", () => {
				if (this.ready && !this.unloading) void this.flushAllPending(true);
			}),
		);
		this.registerDomEvent(window, "beforeunload", () => {
			// Pending operations are also persisted during capture; this is a best-effort final append.
			void this.flushAllPending(true);
		});

		this.app.workspace.onLayoutReady(() => void this.initialize());
	}

	onunload(): void {
		this.unloading = true;
		for (const runtime of this.runtimes.values()) this.clearTimers(runtime);
		if (this.persistTimer !== null) window.clearTimeout(this.persistTimer);
		void this.flushAllPending(true);
		void this.savePluginData();
	}

	private async loadPluginData(): Promise<void> {
		const raw = (await this.loadData()) as Partial<PluginData> | null;
		this.data = {
			...structuredClone(DEFAULT_DATA),
			...raw,
			version: DATA_VERSION,
			legacyLogFolders: Array.isArray(raw?.legacyLogFolders) ? raw.legacyLogFolders : [],
			selectedFolders: Array.isArray(raw?.selectedFolders) ? raw.selectedFolders : [],
			excludedFolders: Array.isArray(raw?.excludedFolders) ? raw.excludedFolders : [],
			excludedNotes: Array.isArray(raw?.excludedNotes) ? raw.excludedNotes : [],
			records: raw?.records && typeof raw.records === "object" ? raw.records : {},
			pending: raw?.pending && typeof raw.pending === "object" ? raw.pending : {},
		};
		this.data.logFolder = this.validateStoredLogFolder(this.data.logFolder);
		this.data.debounceSeconds = Number.isFinite(this.data.debounceSeconds) ? Math.max(1, this.data.debounceSeconds) : 10;
		this.data.maxGroupSeconds = Number.isFinite(this.data.maxGroupSeconds) ? Math.max(1, this.data.maxGroupSeconds) : 30;
		this.data.minChangedCharacters = Number.isFinite(this.data.minChangedCharacters) ? Math.max(0, this.data.minChangedCharacters) : 5;
		this.data.crossNoteMinCharacters = Number.isFinite(this.data.crossNoteMinCharacters)
			? Math.max(20, Math.floor(this.data.crossNoteMinCharacters))
			: 40;
		this.data.insertionColor = validColor(this.data.insertionColor, DEFAULT_DATA.insertionColor);
		this.data.deletionColor = validColor(this.data.deletionColor, DEFAULT_DATA.deletionColor);
		this.data.crossNotePasteColor = validColor(this.data.crossNotePasteColor, DEFAULT_DATA.crossNotePasteColor);
		this.data.selectedFolders = this.data.selectedFolders.filter((path) => !this.isLogPath(path));
		this.data.excludedNotes = this.data.excludedNotes.filter((path) => !this.isLogPath(path));
		for (const [id, record] of Object.entries(this.data.records)) {
			record.id = id;
			record.enrolled = Boolean(record.enrolled);
			record.deleted = Boolean(record.deleted);
			record.customLogName = typeof record.customLogName === "boolean" ? record.customLogName : !hasRecordIdSuffix(record.logPath, id);
		}
	}

	private validateStoredLogFolder(value: unknown): string {
		if (typeof value !== "string" || !value.trim() || value === "/" || value.startsWith("/")) return DEFAULT_DATA.logFolder;
		if (value.replace(/\\/g, "/").split("/").some((part) => part === ".." || part === ".")) return DEFAULT_DATA.logFolder;
		return normalizePath(value);
	}

	private savePluginData(): Promise<void> {
		this.saveChain = this.saveChain
			.catch((error) => console.error("Tracked Changes: previous settings save failed", error))
			.then(() => this.saveData(this.data));
		return this.saveChain;
	}

	private schedulePersist(): void {
		if (this.persistTimer !== null) window.clearTimeout(this.persistTimer);
		this.persistTimer = window.setTimeout(() => {
			this.persistTimer = null;
			void this.savePluginData();
		}, 200);
	}

	private async initialize(): Promise<void> {
		try {
			await this.ensureFolder(this.data.logFolder);
			for (const record of Object.values(this.data.records)) {
				if (record.enrolled && !record.deleted && !this.isLogPath(record.sourcePath)) this.pathIndex.set(record.sourcePath, record.id);
				await this.loadRuntime(record, false);
			}
			this.ready = true;
			for (const record of Object.values(this.data.records)) {
				if (!record.customLogName) await this.renameLogForSource(record, false);
			}
			for (const file of this.app.vault.getMarkdownFiles()) {
				if (!this.pathIndex.has(file.path) && this.shouldAutoTrack(file.path)) await this.enrollFile(file);
			}
			for (const record of Object.values(this.data.records)) {
				const runtime = this.runtimes.get(record.id);
				if (!runtime) continue;
				if (record.enrolled && !record.deleted) {
					const file = this.getMarkdownFile(record.sourcePath);
					if (!file) {
						record.enrolled = false;
						record.deleted = true;
						this.pathIndex.delete(record.sourcePath);
					} else {
						const content = await this.app.vault.read(file);
						if (content !== runtime.currentContent) this.captureContent(record.id, content, new Date(file.stat.mtime).toISOString());
					}
				}
				await this.enqueue(record.id, async () => {
					if (record.deleted && this.data.pending[record.id]) await this.commitPending(record.id, true);
					else await this.recoverPending(record.id);
				});
			}
			await this.savePluginData();
		} catch (error) {
			console.error("Tracked Changes: initialization failed", error);
			new Notice(`Tracked Changes could not initialize: ${error instanceof Error ? error.message : String(error)}`, 10000);
		}
	}

	private async loadRuntime(record: TrackedRecord, reconcile = true): Promise<void> {
		let entries: ChangeEntry[] = [];
		let error: string | null = null;
		let logFile = this.app.vault.getAbstractFileByPath(record.logPath);
		let sourceFile = this.getMarkdownFile(record.sourcePath);

		if (!(logFile instanceof TFile)) {
			if (record.enrolled && !record.deleted && sourceFile) {
				// A missing active log cannot safely continue the old chain. Rebase once.
				record.baseline = await this.app.vault.read(sourceFile);
				record.baselineAt = nowIso();
				delete this.data.pending[record.id];
				await this.createLog(record);
				logFile = this.app.vault.getAbstractFileByPath(record.logPath);
				new Notice(`Tracked Changes: ${record.logPath} was missing. A new history was started from the current source; the old entries could not be recovered.`, 10000);
			} else {
				error = `Log file is missing: ${record.logPath}`;
			}
		}

		if (logFile instanceof TFile) {
			const parsed = parseLog(await this.app.vault.read(logFile));
			entries = parsed.entries;
			if (parsed.errors.length > 0) error = `Log contains invalid records: ${parsed.errors.join("; ")}`;
		}

		let committed = record.baseline;
		try {
			committed = reconstructLatest(record.baseline, entries);
		} catch (reconstructionError) {
			error = `History reconstruction failed: ${reconstructionError instanceof Error ? reconstructionError.message : String(reconstructionError)}`;
		}
		let current = committed;
		const pending = this.data.pending[record.id];
		if (pending) {
			if (entries.some((entry) => entry.id === pending.id)) {
				// The append reached disk but the pending-record cleanup did not.
				delete this.data.pending[record.id];
			} else {
				try {
					current = applyChangeOps(committed, pending.ops);
				} catch (pendingError) {
					error = `Pending recovery failed: ${pendingError instanceof Error ? pendingError.message : String(pendingError)}`;
				}
			}
		}

		this.runtimes.set(record.id, {
			committedContent: committed,
			currentContent: current,
			entries,
			latestEditAt: pending?.lastAt ?? null,
			editSequence: 0,
			error,
			debounceTimer: null,
			maxTimer: null,
			pendingPaste: null,
		});

		if (reconcile && record.enrolled && !record.deleted && sourceFile) {
			const content = await this.app.vault.read(sourceFile);
			if (content !== current) this.captureContent(record.id, content, new Date(sourceFile.stat.mtime).toISOString());
		}
	}

	/* ------------------------ cross-note paste capture ------------------------ */

	private handlePotentialCrossNotePaste(file: TFile, clipboardText: string): void {
		const targetId = this.pathIndex.get(file.path);
		const targetRuntime = targetId ? this.runtimes.get(targetId) : undefined;
		const needle = clipboardText.trim();
		if (!targetId || !targetRuntime || targetRuntime.error) return;
		if (Array.from(needle).length < this.data.crossNoteMinCharacters) return;

		let origin: PasteOrigin | null = null;
		const recent = this.recentCopy;
		if (recent && Date.now() - recent.at <= 30 * 60 * 1000 && recent.text === needle && recent.sourceRecordId !== targetId) {
			const source = this.data.records[recent.sourceRecordId];
			if (source && this.pathIndex.get(source.sourcePath) === source.id) {
				origin = {
					kind: "cross-note-paste",
					sourceRecordId: source.id,
					sourcePath: source.sourcePath,
					matchedBy: "recent-copy",
				};
			}
		}

		if (!origin) {
			const candidates: TrackedRecord[] = [];
			const seen = new Set<string>();
			for (const [, sourceId] of this.pathIndex) {
				if (sourceId === targetId || seen.has(sourceId)) continue;
				seen.add(sourceId);
				const source = this.data.records[sourceId];
				const runtime = this.runtimes.get(sourceId);
				if (source && runtime && !runtime.error && runtime.currentContent.includes(needle)) candidates.push(source);
			}
			if (candidates.length > 0) {
				const first = candidates[0];
				const names = candidates.slice(0, 3).map((record) => record.sourcePath);
				const suffix = candidates.length > 3 ? ` and ${candidates.length - 3} more` : "";
				origin = {
					kind: "cross-note-paste",
					sourceRecordId: candidates.length === 1 ? first.id : null,
					sourcePath: candidates.length === 1 ? first.sourcePath : `Multiple tracked notes: ${names.join(", ")}${suffix}`,
					matchedBy: "exact-content",
				};
			}
		}

		if (!origin) return;
		targetRuntime.pendingPaste = { origin, at: nowIso() };
		// Close the preceding ordinary group before the editor-change event queues the paste group.
		void this.enqueue(targetId, () => this.commitPending(targetId, true));
	}

	/* ------------------------------ capture ------------------------------ */

	private captureEditorContent(file: TFile, content: string): void {
		if (file.extension.toLowerCase() !== "md" || this.isLogPath(file.path)) return;
		const id = this.pathIndex.get(file.path);
		if (!id) return;
		this.captureContent(id, content, nowIso());
	}

	private async captureFromVault(file: TFile): Promise<void> {
		if (file.extension.toLowerCase() !== "md" || this.isLogPath(file.path)) return;
		const id = this.pathIndex.get(file.path);
		const runtime = id ? this.runtimes.get(id) : undefined;
		if (!id || !runtime) return;
		const sequence = runtime.editSequence;
		try {
			const content = await this.app.vault.read(file);
			// An editor event delivered during the asynchronous read is newer.
			if (runtime.editSequence !== sequence) return;
			this.captureContent(id, content, new Date(file.stat.mtime).toISOString());
		} catch (error) {
			console.error(`Tracked Changes: failed to read ${file.path}`, error);
		}
	}

	private captureContent(id: string, content: string, at: string): void {
		const runtime = this.runtimes.get(id);
		if (!runtime || runtime.error) return;
		runtime.editSequence++;
		if (runtime.currentContent === content) return;
		runtime.currentContent = content;
		runtime.latestEditAt = at;
		void this.enqueue(id, () => this.updatePending(id));
	}

	private async updatePending(id: string): Promise<void> {
		const runtime = this.runtimes.get(id);
		const record = this.data.records[id];
		if (!runtime || !record || runtime.error || !record.enrolled || record.deleted) return;
		let existing: PendingChange | undefined = this.data.pending[id];
		if (runtime.pendingPaste && existing) {
			// A failed or still-running preceding flush must not mix ordinary edits with the paste.
			await this.commitPending(id, true);
			if (this.data.pending[id]) return;
			existing = undefined;
		}
		if (runtime.currentContent === runtime.committedContent) {
			delete this.data.pending[id];
			runtime.pendingPaste = null;
			this.clearTimers(runtime);
			this.schedulePersist();
			return;
		}

		const paste = runtime.pendingPaste;
		const at = paste?.at ?? runtime.latestEditAt ?? nowIso();
		const pending: PendingChange = {
			id: existing?.id ?? uniqueId(),
			firstAt: existing?.firstAt ?? at,
			lastAt: at,
			ops: computeChangeOps(runtime.committedContent, runtime.currentContent),
			paste: paste?.origin ?? existing?.paste,
		};
		this.data.pending[id] = pending;
		if (paste) runtime.pendingPaste = null;
		this.scheduleTimers(id, runtime, pending);
		this.schedulePersist();
		if (paste) void this.enqueue(id, () => this.commitPending(id, true));
	}

	private scheduleTimers(id: string, runtime: NoteRuntime, pending: PendingChange): void {
		if (runtime.debounceTimer !== null) window.clearTimeout(runtime.debounceTimer);
		runtime.debounceTimer = window.setTimeout(() => {
			runtime.debounceTimer = null;
			void this.enqueue(id, () => this.commitPending(id, false));
		}, this.data.debounceSeconds * 1000);

		if (runtime.maxTimer !== null) window.clearTimeout(runtime.maxTimer);
		const deadline = new Date(pending.firstAt).getTime() + this.data.maxGroupSeconds * 1000;
		runtime.maxTimer = window.setTimeout(() => {
			runtime.maxTimer = null;
			void this.enqueue(id, () => this.commitPending(id, false));
		}, Math.max(0, deadline - Date.now()));
	}

	private clearTimers(runtime: NoteRuntime): void {
		if (runtime.debounceTimer !== null) window.clearTimeout(runtime.debounceTimer);
		if (runtime.maxTimer !== null) window.clearTimeout(runtime.maxTimer);
		runtime.debounceTimer = null;
		runtime.maxTimer = null;
	}

	private async recoverPending(id: string): Promise<void> {
		const pending = this.data.pending[id];
		const runtime = this.runtimes.get(id);
		if (!pending || !runtime || runtime.error) return;
		if (pending.paste) {
			await this.commitPending(id, true);
			return;
		}
		const idleFor = Date.now() - new Date(pending.lastAt).getTime();
		const age = Date.now() - new Date(pending.firstAt).getTime();
		if (idleFor >= this.data.debounceSeconds * 1000 || age >= this.data.maxGroupSeconds * 1000) {
			await this.commitPending(id, false);
		} else {
			this.scheduleTimers(id, runtime, pending);
		}
	}

	private async commitPending(id: string, force: boolean): Promise<void> {
		const runtime = this.runtimes.get(id);
		const record = this.data.records[id];
		const pending = this.data.pending[id];
		if (!runtime || !record || !pending || runtime.error) return;
		if (!force && changedCharacterCount(pending.ops) < this.data.minChangedCharacters) {
			this.clearTimers(runtime);
			await this.savePluginData();
			return;
		}

		const entry: ChangeEntry = {
			v: 1,
			id: pending.id,
			at: pending.lastAt,
			source: record.sourcePath,
			ops: pending.ops,
			paste: pending.paste,
		};
		await this.appendEntry(record, runtime, entry);
		const nextCommitted = applyChangeOps(runtime.committedContent, pending.ops);
		runtime.committedContent = nextCommitted;
		if (!runtime.entries.some((item) => item.id === entry.id)) runtime.entries.push(entry);
		delete this.data.pending[id];
		this.clearTimers(runtime);
		await this.savePluginData();
	}

	private async appendEntry(record: TrackedRecord, runtime: NoteRuntime, entry: ChangeEntry): Promise<void> {
		const existing = this.app.vault.getAbstractFileByPath(record.logPath);
		if (!(existing instanceof TFile)) {
			throw new Error(`Change log ${record.logPath} is missing. Reload the plugin to safely rebase an active note.`);
		}
		// Stable pending IDs plus an on-disk check make uncertain append retries idempotent.
		if (runtime.entries.some((item) => item.id === entry.id)) return;
		const onDisk = parseLog(await this.app.vault.read(existing));
		if (onDisk.entries.some((item) => item.id === entry.id)) return;
		await this.app.vault.append(existing, serializeEntry(entry));
	}

	private enqueue<T>(id: string, task: () => Promise<T>): Promise<T> {
		const previous = this.queues.get(id) ?? Promise.resolve();
		const result = previous.catch(() => undefined).then(task);
		this.queues.set(
			id,
			result.then(
				() => undefined,
				(error) => {
					console.error(`Tracked Changes: operation failed for ${this.data.records[id]?.sourcePath ?? id}`, error);
					new Notice(`Tracked Changes: ${error instanceof Error ? error.message : String(error)}`, 8000);
				},
			),
		);
		return result;
	}

	private async flushPending(id: string, force: boolean): Promise<void> {
		await this.enqueue(id, () => this.commitPending(id, force));
		await this.queues.get(id);
	}

	async flushAllPending(force: boolean): Promise<void> {
		for (const record of Object.values(this.data.records)) await this.flushPending(record.id, force);
		await this.savePluginData();
	}

	async updateGrouping(key: GroupingKey, value: number): Promise<void> {
		if (!Number.isFinite(value) || value === this.data[key]) return;
		await this.flushAllPending(true);
		this.data[key] = Math.round(value);
		await this.savePluginData();
	}

	async updateCrossNoteMinCharacters(value: number): Promise<void> {
		if (!Number.isFinite(value) || !Number.isInteger(value) || value < 20) {
			new Notice("Tracked Changes: cross-note match length must be a whole number of 20 or greater.");
			return;
		}
		this.data.crossNoteMinCharacters = value;
		await this.savePluginData();
		new Notice(`Tracked Changes: cross-note match length set to ${value} characters.`);
	}

	async updateHighlightColor(key: HighlightColorKey, value: string): Promise<void> {
		this.data[key] = validColor(value, DEFAULT_DATA[key]);
		this.applyHighlightColors();
		await this.savePluginData();
	}

	private applyHighlightColors(): void {
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TRACKED_CHANGES)) {
			if (leaf.view instanceof TrackedChangesHistoryView) this.applyHighlightColorsTo(leaf.view.contentEl);
		}
	}

	applyHighlightColorsTo(element: HTMLElement): void {
		element.style.setProperty("--tracked-changes-insertion-color", `${this.data.insertionColor}55`);
		element.style.setProperty("--tracked-changes-deletion-color", `${this.data.deletionColor}55`);
		element.style.setProperty("--tracked-changes-paste-color", `${this.data.crossNotePasteColor}66`);
	}

	private removeHighlightColors(): void {
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TRACKED_CHANGES)) {
			if (!(leaf.view instanceof TrackedChangesHistoryView)) continue;
			const style = leaf.view.contentEl.style;
			style.removeProperty("--tracked-changes-insertion-color");
			style.removeProperty("--tracked-changes-deletion-color");
			style.removeProperty("--tracked-changes-paste-color");
		}
	}

	/* ------------------------- enrollment & paths ------------------------- */

	private getMarkdownFile(path: string): TFile | null {
		const file = this.app.vault.getAbstractFileByPath(path);
		return file instanceof TFile && file.extension.toLowerCase() === "md" ? file : null;
	}

	fileExists(path: string): boolean {
		return this.app.vault.getAbstractFileByPath(path) instanceof TFile;
	}

	isLogPath(path: string): boolean {
		if (!path) return false;
		if (this.transientLogPaths.has(path)) return true;
		if (isPathInside(path, this.data.logFolder)) return true;
		if (this.data.legacyLogFolders.some((folder) => isPathInside(path, folder))) return true;
		return Object.values(this.data.records).some((record) => record.logPath === path);
	}

	isEnrolledPath(path: string): boolean {
		return this.pathIndex.has(path);
	}

	getRecord(id: string): TrackedRecord | undefined {
		return this.data.records[id];
	}

	getAllRecords(): TrackedRecord[] {
		return Object.values(this.data.records).sort((a, b) => {
			if (a.enrolled !== b.enrolled) return a.enrolled ? -1 : 1;
			return a.sourcePath.localeCompare(b.sourcePath);
		});
	}

	getRuntime(id: string): NoteRuntime | undefined {
		return this.runtimes.get(id);
	}

	private shouldAutoTrack(path: string): boolean {
		if (!path.toLowerCase().endsWith(".md") || this.isLogPath(path)) return false;
		return resolveAutoEnrollment(path, this.data.selectedFolders, this.data.excludedFolders, this.data.excludedNotes);
	}

	getFolderSelectionState(folder: TFolder): "checked" | "partial" | "empty" {
		const files = this.app.vault
			.getMarkdownFiles()
			.filter((file) => isPathInside(file.path, folder.path) && !this.isLogPath(file.path));
		if (files.length === 0) return this.data.selectedFolders.includes(folder.path) ? "checked" : "empty";
		const tracked = files.filter((file) => this.pathIndex.has(file.path)).length;
		if (tracked === files.length) return "checked";
		if (tracked > 0) return "partial";
		const hasSelectedDescendant = this.data.selectedFolders.some(
			(path) => path !== folder.path && isPathInside(path, folder.path),
		);
		return hasSelectedDescendant ? "partial" : "empty";
	}

	private async enrollFile(file: TFile): Promise<TrackedRecord | null> {
		if (file.extension.toLowerCase() !== "md" || this.isLogPath(file.path)) return null;
		const currentId = this.pathIndex.get(file.path);
		if (currentId) return this.data.records[currentId];
		const existing = Object.values(this.data.records).find(
			(record) => record.sourcePath === file.path && !record.deleted && !this.isLogPath(record.sourcePath),
		);
		if (existing) {
			existing.enrolled = true;
			this.pathIndex.set(file.path, existing.id);
			if (!this.runtimes.has(existing.id)) await this.loadRuntime(existing, false);
			const content = await this.app.vault.read(file);
			const runtime = this.runtimes.get(existing.id);
			if (runtime && runtime.currentContent !== content) this.captureContent(existing.id, content, new Date(file.stat.mtime).toISOString());
			await this.savePluginData();
			return existing;
		}

		const content = await this.app.vault.read(file);
		const id = uniqueId();
		const timestamp = nowIso();
		const record: TrackedRecord = {
			id,
			sourcePath: file.path,
			logPath: this.makeLogPath(file.path, id),
			baseline: content,
			baselineAt: timestamp,
			createdAt: timestamp,
			enrolled: true,
			deleted: false,
			customLogName: false,
		};
		this.data.records[id] = record;
		this.runtimes.set(id, {
			committedContent: content,
			currentContent: content,
			entries: [],
			latestEditAt: null,
			editSequence: 0,
			error: null,
			debounceTimer: null,
			maxTimer: null,
			pendingPaste: null,
		});
		this.pathIndex.set(file.path, id);
		try {
			await this.createLog(record);
		} catch (error) {
			delete this.data.records[id];
			this.pathIndex.delete(file.path);
			this.runtimes.delete(id);
			throw error;
		}
		await this.savePluginData();
		return record;
	}

	private makeLogPath(sourcePath: string, id: string): string {
		const safe = safeLogBase(sourcePath);
		let candidate = normalizePath(`${this.data.logFolder}/${safe}--${id.slice(0, 8)}.md`);
		if (this.app.vault.getAbstractFileByPath(candidate) || Object.values(this.data.records).some((record) => record.logPath === candidate)) {
			candidate = normalizePath(`${this.data.logFolder}/${safe}--${id}.md`);
		}
		return candidate;
	}

	private defaultLogPath(record: TrackedRecord): string {
		const parent = parentPath(record.logPath) || this.data.logFolder;
		const base = safeLogBase(record.sourcePath);
		const candidates = [
			`${base}--${record.id.slice(0, 8)}.md`,
			`${base}--${record.id}.md`,
			...Array.from({ length: 99 }, (_, index) => `${base}--${record.id.slice(0, 8)}-${index + 2}.md`),
		];
		for (const name of candidates) {
			const path = normalizePath(`${parent}/${name}`);
			const existing = this.app.vault.getAbstractFileByPath(path);
			if (path === record.logPath || !existing) return path;
		}
		throw new Error(`No safe filename is available for ${record.sourcePath}`);
	}

	private async renameLogForSource(record: TrackedRecord, announce = true): Promise<void> {
		if (record.customLogName) return;
		const log = this.app.vault.getAbstractFileByPath(record.logPath);
		if (!(log instanceof TFile)) return;
		let target: string;
		try {
			target = this.defaultLogPath(record);
			if (target === record.logPath) {
				await this.updateLogTitle(record);
				return;
			}
			const oldPath = record.logPath;
			this.expectedLogRenames.set(oldPath, target);
			await this.app.vault.rename(log, target);
			record.logPath = target;
			this.expectedLogRenames.delete(oldPath);
			await this.updateLogTitle(record);
			await this.savePluginData();
			if (announce) new Notice(`Tracked Changes: log renamed to ${fileName(target)}`);
		} catch (error) {
			this.expectedLogRenames.delete(record.logPath);
			console.error("Tracked Changes: log rename failed", error);
			if (announce) new Notice(`Tracked Changes: could not rename the log for ${record.sourcePath}.`, 8000);
		}
	}

	private async updateLogTitle(record: TrackedRecord): Promise<void> {
		const log = this.app.vault.getAbstractFileByPath(record.logPath);
		if (!(log instanceof TFile)) return;
		const content = await this.app.vault.read(log);
		const title = `# Tracked changes: ${record.sourcePath.replace(/\.md$/i, "")}`;
		if (content.startsWith(`${title}\n`)) return;
		const updated = content.replace(/^# Tracked changes:.*$/m, title);
		if (updated !== content) await this.app.vault.modify(log, updated);
	}

	private async createLog(record: TrackedRecord): Promise<void> {
		await this.ensureFolder(parentPath(record.logPath));
		const existing = this.app.vault.getAbstractFileByPath(record.logPath);
		if (existing instanceof TFile) return;
		if (existing) throw new Error(`A folder occupies the log path ${record.logPath}`);
		await this.app.vault.create(record.logPath, logHeader(record));
	}

	private async ensureFolder(path: string): Promise<void> {
		if (!path || path === "/") return;
		let current = "";
		for (const part of normalizePath(path).split("/")) {
			current = current ? `${current}/${part}` : part;
			const existing = this.app.vault.getAbstractFileByPath(current);
			if (existing instanceof TFile) throw new Error(`A file occupies folder path ${current}`);
			if (!existing) {
				try {
					await this.app.vault.createFolder(current);
				} catch (error) {
					if (!this.app.vault.getAbstractFileByPath(current)) throw error;
				}
			}
		}
	}

	async trackNote(path: string): Promise<void> {
		const file = this.getMarkdownFile(path);
		if (!file || this.isLogPath(path)) {
			new Notice("Tracked Changes: choose a Markdown note outside the change-log folders.");
			return;
		}
		this.data.excludedNotes = this.data.excludedNotes.filter((item) => item !== path);
		const record = await this.enrollFile(file);
		await this.savePluginData();
		if (record) new Notice(`Tracked Changes: now tracking ${path}`);
	}

	async untrackNote(path: string): Promise<void> {
		const id = this.pathIndex.get(path);
		if (!id) {
			new Notice("Tracked Changes: this note is not currently tracked.");
			return;
		}
		await this.flushPending(id, true);
		const record = this.data.records[id];
		record.enrolled = false;
		this.pathIndex.delete(path);
		if (!this.data.excludedNotes.includes(path)) this.data.excludedNotes.push(path);
		await this.savePluginData();
		new Notice(`Tracked Changes: stopped tracking ${path}. Its log is preserved.`);
	}

	async trackActiveNote(): Promise<void> {
		const file = this.app.workspace.getActiveFile();
		if (!file) new Notice("Tracked Changes: no active Markdown note.");
		else await this.trackNote(file.path);
	}

	private async untrackActiveNote(): Promise<void> {
		const file = this.app.workspace.getActiveFile();
		if (!file) new Notice("Tracked Changes: no active Markdown note.");
		else await this.untrackNote(file.path);
	}

	async trackFolder(path: string): Promise<void> {
		const folder = this.app.vault.getAbstractFileByPath(path);
		if (!(folder instanceof TFolder) || this.isLogPath(path)) {
			new Notice("Tracked Changes: choose a folder outside the change-log folders.");
			return;
		}
		this.data.selectedFolders = this.data.selectedFolders.filter((item) => !isPathInside(item, path));
		this.data.selectedFolders.push(path);
		this.data.excludedFolders = this.data.excludedFolders.filter((item) => !isPathInside(item, path));
		this.data.excludedNotes = this.data.excludedNotes.filter((item) => !isPathInside(item, path));
		await this.savePluginData();
		const files = this.app.vault
			.getMarkdownFiles()
			.filter((file) => isPathInside(file.path, path) && !this.isLogPath(file.path));
		for (const file of files) await this.enrollFile(file);
		await this.savePluginData();
		new Notice(`Tracked Changes: folder ${path} selected (${files.length} notes).`);
	}

	async untrackFolder(path: string): Promise<void> {
		const records = Object.values(this.data.records).filter(
			(record) => record.enrolled && !record.deleted && isPathInside(record.sourcePath, path),
		);
		for (const record of records) {
			await this.flushPending(record.id, true);
			record.enrolled = false;
			this.pathIndex.delete(record.sourcePath);
		}
		this.data.selectedFolders = this.data.selectedFolders.filter((item) => !isPathInside(item, path));
		if (!this.data.excludedFolders.includes(path)) this.data.excludedFolders.push(path);
		this.data.excludedNotes = this.data.excludedNotes.filter((item) => !isPathInside(item, path));
		await this.savePluginData();
		new Notice(`Tracked Changes: folder ${path} deselected. Existing logs are preserved.`);
	}

	private async onFileCreated(file: TFile): Promise<void> {
		if (file.extension.toLowerCase() !== "md" || this.isLogPath(file.path)) return;
		if (!this.pathIndex.has(file.path) && this.shouldAutoTrack(file.path)) await this.enrollFile(file);
	}

	private async onPathDeleted(file: TAbstractFile): Promise<void> {
		if (file instanceof TFile) {
			const logRecord = Object.values(this.data.records).find((record) => record.logPath === file.path);
			if (logRecord) {
				const runtime = this.runtimes.get(logRecord.id);
				if (runtime) runtime.error = `Log file was deleted: ${file.path}. Reload the plugin to rebase an active note.`;
				return;
			}
			const id = this.pathIndex.get(file.path);
			if (id) {
				this.pathIndex.delete(file.path);
				const record = this.data.records[id];
				await this.flushPending(id, true);
				record.enrolled = false;
				record.deleted = true;
				await this.savePluginData();
				this.settingsTab?.refreshFromPlugin();
			}
			return;
		}
		if (file instanceof TFolder) {
			const records = Object.values(this.data.records).filter(
				(record) => record.enrolled && !record.deleted && isPathInside(record.sourcePath, file.path),
			);
			for (const record of records) {
				this.pathIndex.delete(record.sourcePath);
				await this.flushPending(record.id, true);
				record.enrolled = false;
				record.deleted = true;
			}
			this.data.selectedFolders = this.data.selectedFolders.filter((path) => !isPathInside(path, file.path));
			await this.savePluginData();
			this.settingsTab?.refreshFromPlugin();
		}
	}

	private async onPathRenamed(file: TAbstractFile, oldPath: string): Promise<void> {
		if (file instanceof TFile) {
			const logRecord = Object.values(this.data.records).find((record) => record.logPath === oldPath);
			if (logRecord) {
				const expected = this.expectedLogRenames.get(oldPath) === file.path;
				this.expectedLogRenames.delete(oldPath);
				if (!expected) {
					const base = safeLogBase(logRecord.sourcePath);
					const shortId = logRecord.id.slice(0, 8);
					const name = fileName(file.path);
					const conventional =
						name === `${base}--${shortId}.md` ||
						name === `${base}--${logRecord.id}.md` ||
						(name.startsWith(`${base}--${shortId}-`) && name.endsWith(".md"));
					logRecord.customLogName = !conventional;
				}
				logRecord.logPath = file.path;
				await this.savePluginData();
				this.settingsTab?.refreshFromPlugin();
				return;
			}

			const id = this.pathIndex.get(oldPath);
			if (id) {
				const record = this.data.records[id];
				this.pathIndex.delete(oldPath);
				record.sourcePath = file.path;
				if (this.isLogPath(file.path) || file.extension.toLowerCase() !== "md") {
					await this.flushPending(id, true);
					record.enrolled = false;
					new Notice("Tracked Changes: the source became a non-Markdown file or moved into a protected log folder, so tracking stopped for it.", 8000);
				} else {
					this.pathIndex.set(file.path, id);
				}
			}
			this.data.excludedNotes = this.data.excludedNotes.map((path) => (path === oldPath ? file.path : path));
			await this.savePluginData();
			if (id && file.extension.toLowerCase() === "md" && !this.isLogPath(file.path)) {
				await this.renameLogForSource(this.data.records[id]);
			}
			if (!id && file.extension.toLowerCase() === "md" && this.shouldAutoTrack(file.path)) await this.enrollFile(file);
			this.settingsTab?.refreshFromPlugin();
			return;
		}

		if (file instanceof TFolder) {
			if (isPathInside(this.data.logFolder, oldPath)) {
				const oldRoot = this.data.logFolder;
				this.data.logFolder = replacePathPrefix(this.data.logFolder, oldPath, file.path);
				if (!this.data.legacyLogFolders.includes(oldRoot)) this.data.legacyLogFolders.push(oldRoot);
			}
			for (const record of Object.values(this.data.records)) {
				if (isPathInside(record.logPath, oldPath)) record.logPath = replacePathPrefix(record.logPath, oldPath, file.path);
				if (isPathInside(record.sourcePath, oldPath)) {
					this.pathIndex.delete(record.sourcePath);
					record.sourcePath = replacePathPrefix(record.sourcePath, oldPath, file.path);
				}
			}
			this.data.selectedFolders = this.data.selectedFolders.map((path) => replacePathPrefix(path, oldPath, file.path));
			this.data.excludedFolders = this.data.excludedFolders.map((path) => replacePathPrefix(path, oldPath, file.path));
			this.data.excludedNotes = this.data.excludedNotes.map((path) => replacePathPrefix(path, oldPath, file.path));
			this.rebuildPathIndex();
			for (const record of Object.values(this.data.records)) {
				if (record.enrolled && this.isLogPath(record.sourcePath)) {
					await this.flushPending(record.id, true);
					record.enrolled = false;
					this.pathIndex.delete(record.sourcePath);
				}
			}
			await this.savePluginData();
			for (const markdown of this.app.vault.getMarkdownFiles()) {
				if (isPathInside(markdown.path, file.path) && !this.pathIndex.has(markdown.path) && this.shouldAutoTrack(markdown.path)) {
					await this.enrollFile(markdown);
				}
			}
			this.settingsTab?.refreshFromPlugin();
		}
	}

	private rebuildPathIndex(): void {
		this.pathIndex.clear();
		for (const record of Object.values(this.data.records)) {
			if (record.enrolled && !record.deleted && !this.isLogPath(record.sourcePath)) this.pathIndex.set(record.sourcePath, record.id);
		}
	}

	async changeLogFolder(rawPath: string): Promise<void> {
		let next: string;
		try {
			const raw = rawPath.trim().replace(/\\/g, "/");
			if (!raw || raw === "/" || raw.startsWith("/") || raw.split("/").some((part) => part === ".." || part === ".")) {
				throw new Error("Enter a safe, vault-relative folder path.");
			}
			next = normalizePath(raw);
			if (!next || next === "/" || next.includes("\0")) throw new Error("Invalid log folder.");
		} catch (error) {
			new Notice(`Tracked Changes: ${error instanceof Error ? error.message : String(error)}`);
			return;
		}
		const previous = this.data.logFolder;
		if (next === previous) return;
		await this.flushAllPending(true);

		const copies: Array<{ record: TrackedRecord; oldFile: TFile | null; oldPath: string; newPath: string }> = [];
		try {
			for (const record of Object.values(this.data.records)) {
				const oldPath = record.logPath;
				const existing = this.app.vault.getAbstractFileByPath(oldPath);
				const oldFile = existing instanceof TFile ? existing : null;
				const newPath = normalizePath(`${next}/${fileName(oldPath)}`);
				copies.push({ record, oldFile, oldPath, newPath });
				this.transientLogPaths.add(newPath);
				if (!oldFile) continue;
				const target = this.app.vault.getAbstractFileByPath(newPath);
				if (target instanceof TFolder) throw new Error(`A folder occupies ${newPath}`);
				if (target instanceof TFile) {
					const [oldContent, targetContent] = await Promise.all([this.app.vault.read(oldFile), this.app.vault.read(target)]);
					if (oldContent !== targetContent) throw new Error(`A different file already exists at ${newPath}`);
				}
			}

			await this.ensureFolder(next);
			for (const copy of copies) {
				if (copy.oldFile && !this.app.vault.getAbstractFileByPath(copy.newPath)) {
					// Logs are Markdown text; Vault.create also works before Vault.copy was introduced in 1.8.7.
					await this.app.vault.create(copy.newPath, await this.app.vault.read(copy.oldFile));
				}
			}
			// Validate every destination before changing any association.
			for (const copy of copies) {
				if (!this.app.vault.getAbstractFileByPath(copy.newPath)) throw new Error(`Copied log is missing: ${copy.newPath}`);
			}
			for (const copy of copies) copy.record.logPath = copy.newPath;
			this.data.logFolder = next;
			if (!this.data.legacyLogFolders.includes(previous)) this.data.legacyLogFolders.push(previous);
			await this.savePluginData();
			this.transientLogPaths.clear();

			// Cleanup is non-critical: if it fails, the old copy remains protected as a legacy log.
			for (const copy of copies) {
				try {
					if (copy.oldFile && copy.oldFile.path !== copy.record.logPath && this.app.vault.getAbstractFileByPath(copy.oldFile.path)) {
						await this.app.fileManager.trashFile(copy.oldFile);
					}
				} catch (cleanupError) {
					console.error(`Tracked Changes: could not remove old log copy ${copy.oldFile?.path}`, cleanupError);
				}
			}
			new Notice(`Tracked Changes: logs migrated to ${next}.`);
		} catch (error) {
			this.transientLogPaths.clear();
			for (const copy of copies) copy.record.logPath = copy.oldPath;
			this.data.logFolder = previous;
			console.error("Tracked Changes: log-folder migration failed", error);
			new Notice(`Tracked Changes: migration failed; associations were restored. ${error instanceof Error ? error.message : String(error)}`, 10000);
		}
	}

	/* -------------------------- confirmed deletion -------------------------- */

	confirmDeleteHistory(id: string, onDeleted: () => void): void {
		const record = this.data.records[id];
		if (record) new DeleteHistoryModal(this, record, onDeleted).open();
	}

	async deleteHistory(id: string): Promise<void> {
		const record = this.data.records[id];
		if (!record) return;
		record.enrolled = false;
		this.pathIndex.delete(record.sourcePath);
		if (!this.data.excludedNotes.includes(record.sourcePath)) this.data.excludedNotes.push(record.sourcePath);
		const runtime = this.runtimes.get(id);
		if (runtime) {
			this.clearTimers(runtime);
			runtime.pendingPaste = null;
		}
		await this.queues.get(id);
		delete this.data.pending[id];

		try {
			const log = this.app.vault.getAbstractFileByPath(record.logPath);
			if (log instanceof TFile) await this.app.fileManager.trashFile(log);
		} catch (error) {
			await this.savePluginData();
			new Notice(`Tracked Changes: could not delete ${record.logPath}. The history record was retained so you can retry.`, 8000);
			console.error("Tracked Changes: history deletion failed", error);
			return;
		}

		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TRACKED_CHANGES)) {
			if (leaf.view instanceof TrackedChangesHistoryView && leaf.view.recordId === id) leaf.detach();
		}
		delete this.data.records[id];
		delete this.data.pending[id];
		this.runtimes.delete(id);
		this.queues.delete(id);
		if (this.recentCopy?.sourceRecordId === id) this.recentCopy = null;
		await this.savePluginData();
		new Notice(`Tracked Changes: deleted history for ${record.sourcePath}. The source note was not changed.`);
	}

	/* ------------------------------ viewer ------------------------------ */

	async prepareHistory(id: string): Promise<void> {
		const record = this.data.records[id];
		if (!record) throw new Error("This history record no longer exists.");
		await this.flushPending(id, true);
		await this.loadRuntime(record, false);
	}

	async openHistory(id: string): Promise<void> {
		const record = this.data.records[id];
		if (!record) return;
		const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_TRACKED_CHANGES).find(
			(leaf) => leaf.view instanceof TrackedChangesHistoryView && leaf.view.recordId === id,
		);
		if (existing) {
			await this.app.workspace.revealLeaf(existing);
			await (existing.view as TrackedChangesHistoryView).refresh();
			return;
		}
		const leaf = this.app.workspace.getLeaf("tab");
		await leaf.setViewState({ type: VIEW_TYPE_TRACKED_CHANGES, active: true, state: { recordId: id } });
		await this.app.workspace.revealLeaf(leaf);
	}

	async openFilePath(path: string): Promise<void> {
		const file = this.app.vault.getAbstractFileByPath(path);
		if (!(file instanceof TFile)) {
			new Notice(`Tracked Changes: file not found: ${path}`);
			return;
		}
		await this.app.workspace.getLeaf(false).openFile(file);
	}

	private async openActiveHistory(): Promise<void> {
		const file = this.app.workspace.getActiveFile();
		if (!file) {
			new Notice("Tracked Changes: no active note.");
			return;
		}
		await this.openActiveOrRecord(file);
	}

	private async openActiveOrRecord(file: TFile): Promise<void> {
		const id = this.pathIndex.get(file.path) ?? Object.values(this.data.records).find((record) => record.sourcePath === file.path)?.id;
		if (!id) {
			new Notice("Tracked Changes: this note has no change history.");
			return;
		}
		await this.openHistory(id);
	}

	private async openActiveOrChooseHistory(): Promise<void> {
		const file = this.app.workspace.getActiveFile();
		const id = file
			? this.pathIndex.get(file.path) ?? Object.values(this.data.records).find((record) => record.sourcePath === file.path)?.id
			: undefined;
		if (id) await this.openHistory(id);
		else this.openHistoryPicker();
	}

	private openHistoryPicker(): void {
		const records = this.getAllRecords();
		if (records.length === 0) {
			new Notice("Tracked Changes: no change logs exist yet.");
			return;
		}
		new RecordSuggestModal(this, records, (record) => void this.openHistory(record.id)).open();
	}
}

class DeleteHistoryModal extends Modal {
	constructor(
		private readonly plugin: TrackedChangesPlugin,
		private readonly record: TrackedRecord,
		private readonly onDeleted: () => void,
	) {
		super(plugin.app);
	}

	onOpen(): void {
		this.titleEl.setText("Delete tracked-change history?");
		this.contentEl.createEl("p", { text: `Permanently delete ${this.record.logPath}?` });
		this.contentEl.createEl("p", {
			text: `This removes the baseline and pending history state for ${this.record.sourcePath}, and moves the history note to trash using your Obsidian deletion preference. The source note itself will not be changed. This cannot be undone by the plugin.`,
		});
		const buttons = this.contentEl.createDiv({ cls: "tracked-changes-confirm-buttons" });
		const cancel = buttons.createEl("button", { text: "Cancel" });
		const confirm = buttons.createEl("button", { text: "Delete permanently", cls: "tracked-changes-delete" });
		cancel.addEventListener("click", () => this.close());
		confirm.addEventListener("click", () => {
			cancel.disabled = true;
			confirm.disabled = true;
			void this.plugin.deleteHistory(this.record.id).then(() => {
				this.close();
				this.onDeleted();
			});
		});
	}

	onClose(): void {
		this.contentEl.empty();
	}
}

class RecordSuggestModal extends FuzzySuggestModal<TrackedRecord> {
	constructor(
		private readonly plugin: TrackedChangesPlugin,
		private readonly records: TrackedRecord[],
		private readonly onChoose: (record: TrackedRecord) => void,
	) {
		super(plugin.app);
		this.setPlaceholder("Choose a tracked-change history…");
	}

	getItems(): TrackedRecord[] {
		return this.records;
	}

	getItemText(record: TrackedRecord): string {
		return `${record.sourcePath}${record.deleted ? " (deleted)" : ""}`;
	}

	onChooseItem(record: TrackedRecord): void {
		this.onChoose(record);
	}
}
