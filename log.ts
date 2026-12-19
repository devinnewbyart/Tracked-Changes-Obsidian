import { applyChangeOps, validateChangeOps } from "./diff";
import { operationSummary, type ChangeEntry, type TrackedRecord } from "./types";

export const LOG_CODE_FENCE = "tracked-change";

export function formatTimestamp(value: string | Date): string {
	const date = typeof value === "string" ? new Date(value) : value;
	if (Number.isNaN(date.getTime())) return "Unknown date";
	const pad = (n: number) => String(n).padStart(2, "0");
	const offset = -date.getTimezoneOffset();
	const sign = offset >= 0 ? "+" : "−";
	const absolute = Math.abs(offset);
	return (
		`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
		`${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())} ` +
		`${sign}${pad(Math.floor(absolute / 60))}:${pad(absolute % 60)}`
	);
}

export function logHeader(record: TrackedRecord): string {
	return (
		`# Tracked changes: ${record.sourcePath.replace(/\.md$/i, "")}\n\n` +
		`Source at enrollment: \`${record.sourcePath.replace(/`/g, "'")}\`  \n` +
		`History ID: \`${record.id}\`  \n` +
		`Created: ${formatTimestamp(record.createdAt)}\n\n` +
		"This file is append-only. Each machine-readable block contains the exact inserted and removed text; " +
		"the original document baseline is stored once in the plugin’s data, not repeated here.\n"
	);
}

export function serializeEntry(entry: ChangeEntry): string {
	const { added, removed } = operationSummary(entry.ops);
	const operations = entry.ops.length === 1 ? "1 edit operation" : `${entry.ops.length} edit operations`;
	const pasteLines = entry.paste
		? `**Entry type:** Cross-note paste  \n**Pasted from:** \`${entry.paste.sourcePath.replace(/`/g, "'")}\`  \n` +
			`**Detection:** ${entry.paste.matchedBy === "recent-copy" ? "Recent tracked-note copy" : "Exact tracked-note content match"}  \n`
		: "";
	return (
		`\n---\n\n## ${formatTimestamp(entry.at)}\n\n` +
		`**Source at change:** \`${entry.source.replace(/`/g, "'")}\`  \n` +
		pasteLines +
		`**Change:** +${added} −${removed} characters · ${operations}  \n` +
		`**Entry ID:** \`${entry.id}\`\n\n` +
		`\`\`\`${LOG_CODE_FENCE}\n${JSON.stringify(entry)}\n\`\`\`\n`
	);
}

function isEntry(value: unknown): value is ChangeEntry {
	if (!value || typeof value !== "object") return false;
	const entry = value as Partial<ChangeEntry>;
	const paste = entry.paste;
	const validPaste =
		paste === undefined ||
		(paste !== null &&
			typeof paste === "object" &&
			paste.kind === "cross-note-paste" &&
			(typeof paste.sourceRecordId === "string" || paste.sourceRecordId === null) &&
			typeof paste.sourcePath === "string" &&
			(paste.matchedBy === "recent-copy" || paste.matchedBy === "exact-content"));
	return (
		validPaste &&
		entry.v === 1 &&
		typeof entry.id === "string" &&
		entry.id.length > 0 &&
		typeof entry.at === "string" &&
		!Number.isNaN(new Date(entry.at).getTime()) &&
		typeof entry.source === "string" &&
		validateChangeOps(entry.ops as never)
	);
}

export interface ParsedLog {
	entries: ChangeEntry[];
	errors: string[];
}

/** Parse only plugin-owned fenced blocks; unrelated Markdown is left alone. */
export function parseLog(content: string): ParsedLog {
	const entries: ChangeEntry[] = [];
	const errors: string[] = [];
	const ids = new Set<string>();
	const pattern = /^```tracked-change\s*\n([\s\S]*?)^```\s*$/gm;
	let match: RegExpExecArray | null;
	while ((match = pattern.exec(content)) !== null) {
		try {
			const parsed: unknown = JSON.parse(match[1]);
			if (!isEntry(parsed)) throw new Error("Invalid entry schema");
			if (ids.has(parsed.id)) {
				errors.push(`Duplicate entry ID ${parsed.id} was ignored`);
				continue;
			}
			ids.add(parsed.id);
			entries.push(parsed);
		} catch (error) {
			errors.push(error instanceof Error ? error.message : String(error));
		}
	}
	return { entries, errors };
}

export function reconstructAt(baseline: string, entries: ChangeEntry[], throughIndex: number): string {
	let result = baseline;
	for (let index = 0; index <= throughIndex; index++) {
		result = applyChangeOps(result, entries[index].ops);
	}
	return result;
}

export function reconstructLatest(baseline: string, entries: ChangeEntry[]): string {
	return reconstructAt(baseline, entries, entries.length - 1);
}
