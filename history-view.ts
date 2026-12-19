import { ItemView, Notice, setIcon, type ViewStateResult, type WorkspaceLeaf } from "obsidian";
import { reconstructAt } from "./log";
import { formatTimestamp } from "./log";
import { VIEW_TYPE_TRACKED_CHANGES, type ChangeEntry } from "./types";
import type TrackedChangesPlugin from "./main";

type ViewMode = "after" | "before" | "inline";

export class TrackedChangesHistoryView extends ItemView {
	recordId: string | null = null;
	private selectedIndex = -1;
	private mode: ViewMode = "after";
	private renderRevision = 0;
	private visibleDocumentText = "";

	constructor(leaf: WorkspaceLeaf, private readonly plugin: TrackedChangesPlugin) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE_TRACKED_CHANGES;
	}

	getDisplayText(): string {
		return "Changes";
	}

	getIcon(): string {
		return "history";
	}

	getState(): Record<string, unknown> {
		return { recordId: this.recordId };
	}

	async setState(state: { recordId?: string }, _result: ViewStateResult): Promise<void> {
		this.recordId = typeof state.recordId === "string" ? state.recordId : null;
		await this.refresh();
	}

	async setRecord(recordId: string): Promise<void> {
		this.recordId = recordId;
		this.selectedIndex = -1;
		await this.refresh();
	}

	async onOpen(): Promise<void> {
		await this.refresh();
	}

	async refresh(): Promise<void> {
		const revision = ++this.renderRevision;
		this.visibleDocumentText = "";
		this.contentEl.empty();
		this.contentEl.addClass("tracked-changes-view");
		this.plugin.applyHighlightColorsTo(this.contentEl);
		if (!this.recordId) {
			this.renderRecordPicker();
			return;
		}
		const loading = this.contentEl.createDiv({ cls: "tracked-changes-empty", text: "Loading history…" });
		try {
			await this.plugin.prepareHistory(this.recordId);
			if (revision !== this.renderRevision) return;
			loading.remove();
			this.renderHistory();
		} catch (error) {
			if (revision !== this.renderRevision) return;
			loading.setText(error instanceof Error ? error.message : String(error));
		}
	}

	private renderRecordPicker(): void {
		this.contentEl.createEl("h3", { text: "Tracked changes" });
		const records = this.plugin.getAllRecords();
		if (records.length === 0) {
			this.contentEl.createDiv({ cls: "tracked-changes-empty", text: "No change logs exist yet." });
			return;
		}
		const select = this.contentEl.createEl("select", { cls: "tracked-changes-record-picker" });
		select.createEl("option", { text: "Choose a source note…", value: "" });
		for (const record of records) {
			select.createEl("option", { text: `${record.sourcePath}${record.deleted ? " (deleted)" : ""}`, value: record.id });
		}
		select.addEventListener("change", () => {
			if (select.value) void this.setRecord(select.value);
		});
	}

	private renderHistory(): void {
		this.visibleDocumentText = "";
		this.contentEl.empty();
		const record = this.recordId ? this.plugin.getRecord(this.recordId) : undefined;
		if (!record) {
			this.renderRecordPicker();
			return;
		}
		const runtime = this.plugin.getRuntime(record.id);
		if (!runtime) throw new Error("History is not loaded.");

		const toolbar = this.contentEl.createDiv({ cls: "tracked-changes-toolbar" });
		const recordSelect = toolbar.createEl("select", { cls: "tracked-changes-record-picker" });
		for (const item of this.plugin.getAllRecords()) {
			const option = recordSelect.createEl("option", {
				text: `${item.sourcePath}${item.deleted ? " (deleted)" : !item.enrolled ? " (not tracked)" : ""}`,
				value: item.id,
			});
			if (item.id === record.id) option.selected = true;
		}
		recordSelect.addEventListener("change", () => void this.setRecord(recordSelect.value));

		const sourceButton = toolbar.createEl("button", { text: "Source", title: "Open the current source note" });
		sourceButton.disabled = record.deleted || !this.plugin.fileExists(record.sourcePath);
		sourceButton.addEventListener("click", () => void this.plugin.openFilePath(record.sourcePath));
		const logButton = toolbar.createEl("button", { text: "Change log", title: "Open the append-only Markdown log" });
		logButton.addEventListener("click", () => void this.plugin.openFilePath(record.logPath));
		const refreshButton = toolbar.createEl("button", { attr: { "aria-label": "Refresh history", title: "Refresh history" } });
		setIcon(refreshButton, "refresh-cw");
		refreshButton.addEventListener("click", () => void this.refresh());
		const copyButton = toolbar.createEl("button", {
			text: "Copy text",
			title: "Copy the currently displayed document text",
			attr: { type: "button" },
		});
		copyButton.addEventListener("click", () => void this.copyVisibleDocument());

		this.contentEl.createEl("h3", { text: record.sourcePath, cls: "tracked-changes-source-title" });
		const status = record.deleted ? "Source deleted; reconstruction uses retained records." : record.enrolled ? "Tracked" : "Tracking stopped; log retained";
		this.contentEl.createDiv({ cls: "tracked-changes-status", text: status });
		if (runtime.error) {
			this.contentEl.createDiv({ cls: "tracked-changes-error", text: runtime.error });
			return;
		}

		const entries = runtime.entries;
		if (this.selectedIndex < -1 || this.selectedIndex >= entries.length) this.selectedIndex = entries.length - 1;
		if (entries.length === 0) {
			this.contentEl.createDiv({
				cls: "tracked-changes-empty",
				text: "No committed changes yet. The document below is the enrollment baseline. Opening this view flushes any pending edit group.",
			});
			this.renderPlainDocument(record.baseline);
			return;
		}

		const navigation = this.contentEl.createDiv({ cls: "tracked-changes-navigation" });
		const previous = navigation.createEl("button", { text: "← Newer" });
		const timestampSelect = navigation.createEl("select", { cls: "tracked-changes-timestamps" });
		const next = navigation.createEl("button", { text: "Older →" });
		entries.forEach((entry, index) => {
			const option = timestampSelect.createEl("option", {
				text: `${index + 1}/${entries.length} · ${formatTimestamp(entry.at)}${entry.paste ? " · Cross-note paste" : ""}`,
				value: String(index),
			});
			option.selected = index === this.selectedIndex;
		});
		previous.disabled = this.selectedIndex >= entries.length - 1;
		next.disabled = this.selectedIndex <= 0;
		previous.addEventListener("click", () => {
			this.selectedIndex = Math.min(entries.length - 1, this.selectedIndex + 1);
			this.renderHistory();
		});
		next.addEventListener("click", () => {
			this.selectedIndex = Math.max(0, this.selectedIndex - 1);
			this.renderHistory();
		});
		timestampSelect.addEventListener("change", () => {
			this.selectedIndex = Number(timestampSelect.value);
			this.renderHistory();
		});

		const modes = this.contentEl.createDiv({ cls: "tracked-changes-modes" });
		for (const [mode, label] of [["after", "After change"], ["before", "Before change"], ["inline", "Inline changes"]] as const) {
			const button = modes.createEl("button", { text: label, cls: mode === this.mode ? "is-active" : "" });
			button.setAttr("aria-pressed", String(mode === this.mode));
			button.addEventListener("click", () => {
				this.mode = mode;
				this.renderHistory();
			});
		}
		const entry = entries[this.selectedIndex];
		this.contentEl.createDiv({
			cls: "tracked-changes-entry-label",
			text: `${formatTimestamp(entry.at)} · ${entry.paste ? "Cross-note paste · " : ""}${entry.ops.length} operation${entry.ops.length === 1 ? "" : "s"}`,
		});
		if (entry.paste) {
			const attribution = this.contentEl.createDiv({ cls: "tracked-changes-paste-attribution" });
			attribution.createSpan({ text: `Pasted from: ${entry.paste.sourcePath}` });
			if (entry.paste.sourceRecordId) {
				const source = this.plugin.getRecord(entry.paste.sourceRecordId);
				if (source && !source.deleted && this.plugin.fileExists(source.sourcePath)) {
					const openSource = attribution.createEl("button", { text: "Open source note" });
					openSource.addEventListener("click", () => void this.plugin.openFilePath(source.sourcePath));
				}
			}
		}
		this.contentEl.createDiv({
			cls: "tracked-changes-legend",
			text: this.mode === "inline" ? "Strikethrough text was removed; highlighted inserted text was added." : "The complete reconstructed source is shown with the selected entry highlighted.",
		});

		try {
			const before = reconstructAt(record.baseline, entries, this.selectedIndex - 1);
			this.renderDiffDocument(before, entry);
		} catch (error) {
			this.contentEl.createDiv({
				cls: "tracked-changes-error",
				text: `Cannot reconstruct this entry: ${error instanceof Error ? error.message : String(error)}`,
			});
		}
	}

	private renderPlainDocument(text: string): void {
		this.visibleDocumentText = text;
		const pre = this.contentEl.createEl("pre", { cls: "tracked-changes-document" });
		pre.appendChild(activeDocument.createTextNode(text));
	}

	private renderDiffDocument(before: string, entry: ChangeEntry): void {
		const parts: string[] = [];
		const pre = this.contentEl.createEl("pre", { cls: "tracked-changes-document" });
		const append = (text: string, cls?: string) => {
			if (!text) return;
			parts.push(text);
			if (cls) pre.createSpan({ text, cls });
			else pre.appendChild(activeDocument.createTextNode(text));
		};
		let cursor = 0;
		for (const op of entry.ops) {
			if (before.slice(op.start, op.end) !== op.removed) throw new Error("Removed text does not match the reconstructed state");
			append(before.slice(cursor, op.start));
			if (this.mode !== "after") append(op.removed, "tracked-changes-removed");
			if (this.mode !== "before") append(op.inserted, entry.paste ? "tracked-changes-cross-note-paste" : "tracked-changes-inserted");
			cursor = op.end;
		}
		append(before.slice(cursor));
		this.visibleDocumentText = parts.join("");
	}

	private async copyVisibleDocument(): Promise<void> {
		if (!this.visibleDocumentText) {
			new Notice("Tracked Changes: there is no document text to copy.");
			return;
		}
		try {
			await activeWindow.navigator.clipboard.writeText(this.visibleDocumentText);
			new Notice("Tracked Changes: visible document text copied.");
		} catch (error) {
			console.error("Tracked Changes: clipboard copy failed", error);
			new Notice("Tracked Changes: could not access the clipboard. Select the document text and copy it manually.", 8000);
		}
	}
}
