import { App, PluginSettingTab, Setting, TFile, TFolder, setIcon } from "obsidian";
import type TrackedChangesPlugin from "./main";
import type { HighlightColorKey } from "./types";

export class TrackedChangesSettingTab extends PluginSettingTab {
	constructor(app: App, private readonly plugin: TrackedChangesPlugin) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		containerEl.addClass("tracked-changes-settings");
		containerEl.createEl("p", {
			text: "Select individual notes or folders. Folder selection is recursive; deselect any note or subfolder to create an explicit exclusion. A dash means partial selection.",
			cls: "tracked-changes-description",
		});

		new Setting(containerEl).setName("Notes and folders").setHeading();
		new Setting(containerEl)
			.setDesc("Checked: all current descendants tracked. Dash: partially tracked. Empty: not tracked. Already enrolled notes stay tracked if moved elsewhere.")
			.addButton((button) =>
				button.setButtonText("Track active note").onClick(() => void this.plugin.trackActiveNote().then(() => this.display())),
			)
			.addButton((button) => button.setButtonText("Refresh tree").onClick(() => this.display()));
		this.renderTree();

		new Setting(containerEl).setName("Edit grouping").setHeading();
		new Setting(containerEl)
			.setName("Inactivity delay")
			.setDesc("Commit a group after this many seconds without another captured edit.")
			.addSlider((slider) =>
				slider
					.setLimits(1, 60, 1)
					.setValue(this.plugin.data.debounceSeconds)
					.setDynamicTooltip()
					.onChange((value) => void this.plugin.updateGrouping("debounceSeconds", value)),
			);
		new Setting(containerEl)
			.setName("Maximum group duration")
			.setDesc("Commit during continuous editing when the group reaches this age.")
			.addSlider((slider) =>
				slider
					.setLimits(5, 300, 5)
					.setValue(this.plugin.data.maxGroupSeconds)
					.setDynamicTooltip()
					.onChange((value) => void this.plugin.updateGrouping("maxGroupSeconds", value)),
			);
		new Setting(containerEl)
			.setName("Minimum changed characters")
			.setDesc("Inserted plus deleted characters. Smaller idle groups remain pending until more edits or a boundary flush.")
			.addSlider((slider) =>
				slider
					.setLimits(0, 100, 1)
					.setValue(this.plugin.data.minChangedCharacters)
					.setDynamicTooltip()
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
		let folderValue = this.plugin.data.logFolder;
		new Setting(containerEl)
			.setName("Tracked Changes folder")
			.setDesc("Existing logs are copied to the new folder before the association is updated. The old folder remains protected from tracking.")
			.addText((text) =>
				text.setValue(folderValue).onChange((value) => {
					folderValue = value;
				}),
			)
			.addButton((button) =>
				button.setButtonText("Apply and migrate").onClick(async () => {
					await this.plugin.changeLogFolder(folderValue);
					this.display();
				}),
			);

		new Setting(containerEl).setName("History logs").setHeading();
		const records = this.plugin.getAllRecords();
		if (records.length === 0) containerEl.createEl("p", { text: "No history logs yet.", cls: "tracked-changes-description" });
		for (const record of records) {
			const state = record.deleted ? "Deleted source" : record.enrolled ? "Tracked" : "Tracking stopped";
			const runtime = this.plugin.getRuntime(record.id);
			new Setting(containerEl)
				.setName(record.sourcePath)
				.setDesc(`${state} · ${record.logPath}${runtime?.error ? ` · ${runtime.error}` : ""}`)
				.addButton((button) => button.setButtonText("Open history").onClick(() => void this.plugin.openHistory(record.id)))
				.addExtraButton((button) =>
					button.setIcon("file-text").setTooltip("Open change log").onClick(() => void this.plugin.openFilePath(record.logPath)),
				)
				.addButton((button) =>
					button
						.setButtonText("Delete")
						.setWarning()
						.onClick(() => this.plugin.confirmDeleteHistory(record.id, () => this.display())),
				);
		}
	}

	private renderTree(): void {
		const host = this.containerEl.createDiv({ cls: "tracked-changes-tree" });
		const renderFolder = (folder: TFolder, depth: number, parent: HTMLElement) => {
			if (this.plugin.isLogPath(folder.path)) return;
			const row = parent.createDiv({ cls: "tracked-changes-tree-row" });
			row.style.setProperty("--tracked-changes-depth", String(depth));
			const toggle = row.createEl("button", { cls: "tracked-changes-tree-toggle", attr: { "aria-label": `Expand ${folder.path}` } });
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
			toggle.addEventListener("click", () => setExpanded(!expanded));
			checkbox.addEventListener("change", () => {
				checkbox.disabled = true;
				// Clicking a checked or partially selected folder deselects it; clicking an empty one selects it.
				const action = state === "empty" ? this.plugin.trackFolder(folder.path) : this.plugin.untrackFolder(folder.path);
				void action.finally(() => this.display());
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
		renderFolder(this.app.vault.getRoot(), 0, host);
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
			void action.finally(() => this.display());
		});
	}
}
