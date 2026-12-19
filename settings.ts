import {
	App,
	PluginSettingTab,
	Setting,
	TFile,
	TFolder,
	requireApiVersion,
	setIcon,
	type SettingDefinitionItem,
} from "obsidian";
import type TrackedChangesPlugin from "./main";
import type { HighlightColorKey, TrackedRecord } from "./types";

export class TrackedChangesSettingTab extends PluginSettingTab {
	constructor(app: App, private readonly plugin: TrackedChangesPlugin) {
		super(app, plugin);
	}

	/** Obsidian 1.13+ renders these definitions and includes them in settings search. */
	getSettingDefinitions(): SettingDefinitionItem[] {
		this.containerEl.addClass("tracked-changes-settings");
		const refresh = () => {
			if (requireApiVersion("1.13.0")) this.update();
		};
		return [
			{
				type: "group",
				heading: "Notes and folders",
				items: [
					{
						name: "Selection actions",
						desc: "Checked: all current descendants tracked. Dash: partially tracked. Empty: not tracked. Already enrolled notes stay tracked if moved elsewhere.",
						render: (setting) => this.renderSelectionActions(setting, refresh),
					},
					{
						name: "Vault contents",
						searchable: false,
						render: (setting) => this.renderTree(setting.settingEl),
					},
				],
			},
			{
				type: "group",
				heading: "Edit grouping",
				items: [
					{
						name: "Inactivity delay",
						desc: "Commit a group after this many seconds without another captured edit.",
						control: { type: "slider", key: "debounceSeconds", min: 1, max: 60, step: 1 },
					},
					{
						name: "Maximum group duration",
						desc: "Commit during continuous editing when the group reaches this age.",
						control: { type: "slider", key: "maxGroupSeconds", min: 5, max: 300, step: 5 },
					},
					{
						name: "Minimum changed characters",
						desc: "Inserted plus deleted characters. Smaller idle groups remain pending until more edits or a boundary flush.",
						control: { type: "slider", key: "minChangedCharacters", min: 0, max: 100, step: 1 },
					},
					{
						name: "Pending changes",
						desc: "Force every pending group into its append-only log, including groups below the character threshold.",
						action: () => {
							void this.plugin.flushAllPending(true).then(refresh);
						},
					},
				],
			},
			{
				type: "group",
				heading: "Cross-note pastes",
				items: [
					{
						name: "Minimum pasted-text length",
						desc: "Minimum characters used to classify a cross-note paste. Shorter pastes are still logged normally with insertion highlighting.",
						control: {
							type: "number",
							key: "crossNoteMinCharacters",
							min: 20,
							step: 1,
							validate: (value) => Number.isInteger(value) && value >= 20 ? undefined : "Enter a whole number of 20 or greater.",
						},
					},
				],
			},
			{
				type: "group",
				heading: "Highlight colors",
				items: [
					{
						name: "Insertion",
						desc: "Background color for inserted text in the Changes window.",
						control: { type: "color", key: "insertionColor" },
					},
					{
						name: "Deletion",
						desc: "Background color for removed text in the Changes window.",
						control: { type: "color", key: "deletionColor" },
					},
					{
						name: "Cross-note paste",
						desc: "Separate background color for detected pastes from another tracked note.",
						control: { type: "color", key: "crossNotePasteColor" },
					},
				],
			},
			{
				type: "group",
				heading: "Storage",
				items: [
					{
						name: "Tracked Changes folder",
						searchable: false,
						render: (setting) => this.renderStorageSetting(setting, refresh),
					},
				],
			},
			{
				type: "group",
				heading: "History logs",
				items: this.plugin.getAllRecords().length === 0
					? [{
						name: "History logs",
						searchable: false,
						render: (setting) => {
							setting.settingEl.createEl("p", { text: "No history logs yet.", cls: "tracked-changes-description" });
						},
					}]
					: this.plugin.getAllRecords().map((record) => ({
						name: record.sourcePath,
						searchable: false,
						render: (setting: Setting) => this.renderHistoryRecord(setting, record, refresh),
					})),
			},
		];
	}

	getControlValue(key: string): unknown {
		switch (key) {
			case "debounceSeconds": return this.plugin.data.debounceSeconds;
			case "maxGroupSeconds": return this.plugin.data.maxGroupSeconds;
			case "minChangedCharacters": return this.plugin.data.minChangedCharacters;
			case "crossNoteMinCharacters": return this.plugin.data.crossNoteMinCharacters;
			case "insertionColor": return this.plugin.data.insertionColor;
			case "deletionColor": return this.plugin.data.deletionColor;
			case "crossNotePasteColor": return this.plugin.data.crossNotePasteColor;
			default: return undefined;
		}
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		switch (key) {
			case "debounceSeconds":
			case "maxGroupSeconds":
			case "minChangedCharacters":
				await this.plugin.updateGrouping(key, Number(value));
				return;
			case "crossNoteMinCharacters":
				await this.plugin.updateCrossNoteMinCharacters(Number(value));
				return;
			case "insertionColor":
			case "deletionColor":
			case "crossNotePasteColor":
				await this.plugin.updateHighlightColor(key, String(value));
				return;
			default:
				throw new Error(`Unknown Tracked Changes setting: ${key}`);
		}
	}

	/** Fallback for Obsidian versions before 1.13; newer versions use getSettingDefinitions(). */
	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		containerEl.addClass("tracked-changes-settings");
		containerEl.createEl("p", {
			text: "Select individual notes or folders. Folder selection is recursive; deselect any note or subfolder to create an explicit exclusion. A dash means partial selection.",
			cls: "tracked-changes-description",
		});

		new Setting(containerEl).setName("Notes and folders").setHeading();
		this.renderSelectionActions(new Setting(containerEl), () => this.display());
		this.renderTree(containerEl);

		new Setting(containerEl).setName("Edit grouping").setHeading();
		new Setting(containerEl)
			.setName("Inactivity delay")
			.setDesc("Commit a group after this many seconds without another captured edit.")
			.addSlider((slider) =>
				slider
					.setLimits(1, 60, 1)
					.setValue(this.plugin.data.debounceSeconds)
					.onChange((value) => void this.plugin.updateGrouping("debounceSeconds", value)),
			);
		new Setting(containerEl)
			.setName("Maximum group duration")
			.setDesc("Commit during continuous editing when the group reaches this age.")
			.addSlider((slider) =>
				slider
					.setLimits(5, 300, 5)
					.setValue(this.plugin.data.maxGroupSeconds)
					.onChange((value) => void this.plugin.updateGrouping("maxGroupSeconds", value)),
			);
		new Setting(containerEl)
			.setName("Minimum changed characters")
			.setDesc("Inserted plus deleted characters. Smaller idle groups remain pending until more edits or a boundary flush.")
			.addSlider((slider) =>
				slider
					.setLimits(0, 100, 1)
					.setValue(this.plugin.data.minChangedCharacters)
					.onChange((value) => void this.plugin.updateGrouping("minChangedCharacters", value)),
			);
		new Setting(containerEl)
			.setName("Pending changes")
			.setDesc("Force every pending group into its append-only log, including groups below the character threshold.")
			.addButton((button) =>
				button
					.setButtonText("Flush now")
					.onClick(() => void this.plugin.flushAllPending(true).then(() => this.display())),
			);

		new Setting(containerEl).setName("Cross-note pastes").setHeading();
		let minimumMatch = String(this.plugin.data.crossNoteMinCharacters);
		new Setting(containerEl)
			.setName("Minimum pasted-text length")
			.setDesc(
				"Minimum characters used to classify a cross-note paste. The minimum is 20 because shorter fragments could produce many accidental matches. Higher values reduce sensitivity; shorter cross-note pastes are still logged normally with insertion highlighting.",
			)
			.addText((text) => {
				text.inputEl.type = "number";
				text.inputEl.min = "20";
				text.inputEl.step = "1";
				text.setValue(minimumMatch).onChange((value) => {
					minimumMatch = value;
				});
			})
			.addButton((button) =>
				button.setButtonText("Apply").onClick(async () => {
					await this.plugin.updateCrossNoteMinCharacters(Number(minimumMatch));
					this.display();
				}),
			);

		new Setting(containerEl).setName("Highlight colors").setHeading();
		const colors: Array<[string, HighlightColorKey, string]> = [
			["Insertion", "insertionColor", "Background color for inserted text in the Changes window."],
			["Deletion", "deletionColor", "Background color for removed text in the Changes window."],
			["Cross-note paste", "crossNotePasteColor", "Separate background color for detected pastes from another tracked note."],
		];
		for (const [name, key, description] of colors) {
			new Setting(containerEl)
				.setName(name)
				.setDesc(description)
				.addText((text) => {
					text.inputEl.type = "color";
					text.inputEl.setAttr("aria-label", `${name} highlight color`);
					text.setValue(this.plugin.data[key]).onChange((value) => void this.plugin.updateHighlightColor(key, value));
				});
		}

		new Setting(containerEl).setName("Storage").setHeading();
		this.renderStorageSetting(new Setting(containerEl), () => this.display());

		new Setting(containerEl).setName("History logs").setHeading();
		const records = this.plugin.getAllRecords();
		if (records.length === 0) containerEl.createEl("p", { text: "No history logs yet.", cls: "tracked-changes-description" });
		for (const record of records) this.renderHistoryRecord(new Setting(containerEl), record, () => this.display());
	}

	private renderSelectionActions(setting: Setting, refresh: () => void): void {
		setting
			.addButton((button) =>
				button.setButtonText("Track active note").onClick(async () => {
					await this.plugin.trackActiveNote();
					refresh();
				}),
			)
			.addButton((button) => button.setButtonText("Refresh tree").onClick(refresh));
	}

	private renderStorageSetting(setting: Setting, refresh: () => void): void {
		let folderValue = this.plugin.data.logFolder;
		setting
			.setDesc("Existing logs are copied to the new folder before the association is updated. The old folder remains protected from tracking.")
			.addText((text) =>
				text.setValue(folderValue).onChange((value) => {
					folderValue = value;
				}),
			)
			.addButton((button) =>
				button.setButtonText("Apply and migrate").onClick(async () => {
					await this.plugin.changeLogFolder(folderValue);
					refresh();
				}),
			);
	}

	private renderHistoryRecord(setting: Setting, record: TrackedRecord, refresh: () => void): void {
		const state = record.deleted ? "Deleted source" : record.enrolled ? "Tracked" : "Tracking stopped";
		const runtime = this.plugin.getRuntime(record.id);
		setting
			.setDesc(`${state} · ${record.logPath}${runtime?.error ? ` · ${runtime.error}` : ""}`)
			.addButton((button) => button.setButtonText("Open history").onClick(() => void this.plugin.openHistory(record.id)))
			.addExtraButton((button) =>
				button.setIcon("file-text").setTooltip("Open change log").onClick(() => void this.plugin.openFilePath(record.logPath)),
			)
			.addButton((button) =>
				button
					.setButtonText("Delete")
					.setClass("tracked-changes-delete")
					.onClick(() => this.plugin.confirmDeleteHistory(record.id, refresh)),
			);
	}

	private renderTree(host: HTMLElement): () => void {
		for (const child of Array.from(host.children)) {
			if (child.classList.contains("tracked-changes-tree")) child.remove();
		}
		const treeHost = host.createDiv({ cls: "tracked-changes-tree" });
		const renderFolder = (folder: TFolder, depth: number, parent: HTMLElement) => {
			if (this.plugin.isLogPath(folder.path)) return;
			const row = parent.createDiv({ cls: "tracked-changes-tree-row" });
			row.style.setProperty("--tracked-changes-depth", String(depth));
			const toggle = row.createEl("button", {
				cls: "tracked-changes-tree-toggle",
				attr: { type: "button", "aria-label": `Expand ${folder.path}` },
			});
			setIcon(toggle, "chevron-right");
			const checkbox = row.createEl("input", { attr: { type: "checkbox", "aria-label": `Track folder ${folder.path}` } });
			const state = this.plugin.getFolderSelectionState(folder);
			checkbox.checked = state === "checked";
			checkbox.indeterminate = state === "partial";
			row.createSpan({ text: folder.path === "/" ? "Vault root" : folder.name, cls: "tracked-changes-folder-name" });
			const children = parent.createDiv({ cls: "tracked-changes-tree-children is-collapsed" });
			let expanded = folder.path === "/";
			const setExpanded = (value: boolean) => {
				expanded = value;
				children.toggleClass("is-collapsed", !expanded);
				setIcon(toggle, expanded ? "chevron-down" : "chevron-right");
				toggle.setAttr("aria-expanded", String(expanded));
			};
			setExpanded(expanded);
			toggle.addEventListener("click", (event) => {
				event.preventDefault();
				event.stopPropagation();
				setExpanded(!expanded);
			});
			checkbox.addEventListener("change", () => {
				checkbox.disabled = true;
				// Clicking a checked or partially selected folder deselects it; clicking an empty one selects it.
				const action = state === "empty" ? this.plugin.trackFolder(folder.path) : this.plugin.untrackFolder(folder.path);
				void action.finally(() => this.refreshSettings());
			});

			const sorted = [...folder.children].sort((a, b) => {
				if (a instanceof TFolder && b instanceof TFile) return -1;
				if (a instanceof TFile && b instanceof TFolder) return 1;
				return a.name.localeCompare(b.name);
			});
			for (const child of sorted) {
				if (child instanceof TFolder) renderFolder(child, depth + 1, children);
				else if (child instanceof TFile && child.extension.toLowerCase() === "md" && !this.plugin.isLogPath(child.path)) {
					this.renderFile(child, depth + 1, children);
				}
			}
		};
		renderFolder(this.app.vault.getRoot(), 0, treeHost);
		return () => treeHost.remove();
	}

	private renderFile(file: TFile, depth: number, parent: HTMLElement): void {
		const row = parent.createDiv({ cls: "tracked-changes-tree-row tracked-changes-file-row" });
		row.style.setProperty("--tracked-changes-depth", String(depth));
		row.createSpan({ cls: "tracked-changes-tree-spacer" });
		const checkbox = row.createEl("input", { attr: { type: "checkbox", "aria-label": `Track note ${file.path}` } });
		checkbox.checked = this.plugin.isEnrolledPath(file.path);
		row.createSpan({ text: file.name, cls: "tracked-changes-file-name" });
		checkbox.addEventListener("change", () => {
			checkbox.disabled = true;
			const action = checkbox.checked ? this.plugin.trackNote(file.path) : this.plugin.untrackNote(file.path);
			void action.finally(() => this.refreshSettings());
		});
	}

	refreshFromPlugin(): void {
		this.refreshSettings();
	}

	private refreshSettings(): void {
		// Newer Obsidian versions render declaratively; older versions use display().
		if (requireApiVersion("1.13.0")) this.update();
		else this.display();
	}
}
