export const VIEW_TYPE_TRACKED_CHANGES = "tracked-changes-history";
export const DATA_VERSION = 3;

export interface ChangeOp {
	/** UTF-16 start offset in the document before this entry. */
	start: number;
	/** UTF-16 end offset in the document before this entry. */
	end: number;
	/** Exact text removed from [start, end). */
	removed: string;
	/** Exact text inserted at start. */
	inserted: string;
}

export interface PasteOrigin {
	kind: "cross-note-paste";
	/** Null when several tracked notes contain the same exact text. */
	sourceRecordId: string | null;
	sourcePath: string;
	matchedBy: "recent-copy" | "exact-content";
}

export interface ChangeEntry {
	v: 1;
	id: string;
	/** ISO timestamp of the last captured edit in this group. */
	at: string;
	/** Destination source path when the entry was committed. */
	source: string;
	ops: ChangeOp[];
	paste?: PasteOrigin;
}

export interface PendingChange {
	id: string;
	firstAt: string;
	lastAt: string;
	/** Operations from the last committed state to the latest in-memory state. */
	ops: ChangeOp[];
	paste?: PasteOrigin;
}

export interface TrackedRecord {
	id: string;
	sourcePath: string;
	logPath: string;
	/** One initial/repair baseline only; never a snapshot per entry. */
	baseline: string;
	baselineAt: string;
	createdAt: string;
	enrolled: boolean;
	deleted: boolean;
	/** Manually renamed logs are not automatically renamed with their source. */
	customLogName?: boolean;
}

export type HighlightColorKey = "insertionColor" | "deletionColor" | "crossNotePasteColor";

export interface PluginData {
	version: number;
	logFolder: string;
	legacyLogFolders: string[];
	selectedFolders: string[];
	excludedFolders: string[];
	excludedNotes: string[];
	records: Record<string, TrackedRecord>;
	pending: Record<string, PendingChange>;
	debounceSeconds: number;
	maxGroupSeconds: number;
	minChangedCharacters: number;
	crossNoteMinCharacters: number;
	insertionColor: string;
	deletionColor: string;
	crossNotePasteColor: string;
}

export const DEFAULT_DATA: PluginData = {
	version: DATA_VERSION,
	logFolder: "Tracked Changes",
	legacyLogFolders: [],
	selectedFolders: [],
	excludedFolders: [],
	excludedNotes: [],
	records: {},
	pending: {},
	debounceSeconds: 10,
	maxGroupSeconds: 30,
	minChangedCharacters: 5,
	crossNoteMinCharacters: 40,
	insertionColor: "#43A047",
	deletionColor: "#E53935",
	crossNotePasteColor: "#8E24AA",
};

export interface PendingPaste {
	origin: PasteOrigin;
	at: string;
}

export interface NoteRuntime {
	committedContent: string;
	currentContent: string;
	entries: ChangeEntry[];
	latestEditAt: string | null;
	editSequence: number;
	error: string | null;
	debounceTimer: number | null;
	maxTimer: number | null;
	pendingPaste: PendingPaste | null;
}

export function isPathInside(path: string, folder: string): boolean {
	if (folder === "/" || folder === "") return true;
	return path === folder || path.startsWith(`${folder}/`);
}

export function isStrictDescendant(path: string, folder: string): boolean {
	if (folder === "/" || folder === "") return path !== "";
	return path.startsWith(`${folder}/`);
}

export function resolveAutoEnrollment(
	path: string,
	selectedFolders: string[],
	excludedFolders: string[],
	excludedNotes: string[],
): boolean {
	if (excludedNotes.includes(path)) return false;
	const depth = (folder: string) => (folder === "/" ? -1 : folder.split("/").length);
	let selectedDepth = -2;
	let excludedDepth = -2;
	for (const folder of selectedFolders) {
		if (isPathInside(path, folder)) selectedDepth = Math.max(selectedDepth, depth(folder));
	}
	for (const folder of excludedFolders) {
		if (isPathInside(path, folder)) excludedDepth = Math.max(excludedDepth, depth(folder));
	}
	// The more specific folder rule wins, so a nested selection can override a broad exclusion.
	return selectedDepth > excludedDepth;
}

export function changedCharacterCount(ops: ChangeOp[]): number {
	let count = 0;
	for (const op of ops) count += Array.from(op.removed).length + Array.from(op.inserted).length;
	return count;
}

export function operationSummary(ops: ChangeOp[]): { added: number; removed: number } {
	let added = 0;
	let removed = 0;
	for (const op of ops) {
		added += Array.from(op.inserted).length;
		removed += Array.from(op.removed).length;
	}
	return { added, removed };
}
