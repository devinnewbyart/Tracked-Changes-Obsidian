import DiffMatchPatch from "diff-match-patch/index.js";
import type { ChangeOp } from "./types";

const dmp = new DiffMatchPatch();
// Bound pathological diff work. A timeout can produce a coarser diff, never an invalid one.
dmp.Diff_Timeout = 1;

/** Convert a character diff into non-overlapping replacements in old-document offsets. */
export function computeChangeOps(before: string, after: string): ChangeOp[] {
	if (before === after) return [];
	const diffs = dmp.diff_main(before, after, false);
	dmp.diff_cleanupSemantic(diffs);

	const ops: ChangeOp[] = [];
	let oldOffset = 0;
	let pending: ChangeOp | null = null;

	const flush = () => {
		if (pending && (pending.removed.length > 0 || pending.inserted.length > 0)) ops.push(pending);
		pending = null;
	};

	for (const [kind, text] of diffs) {
		if (kind === 0) {
			flush();
			oldOffset += text.length;
			continue;
		}
		if (!pending) pending = { start: oldOffset, end: oldOffset, removed: "", inserted: "" };
		if (kind === -1) {
			pending.removed += text;
			oldOffset += text.length;
			pending.end = oldOffset;
		} else if (kind === 1) {
			pending.inserted += text;
		}
	}
	flush();
	return ops;
}

function validateOp(op: ChangeOp): void {
	if (!Number.isInteger(op.start) || !Number.isInteger(op.end) || op.start < 0 || op.end < op.start) {
		throw new Error("Invalid change offsets");
	}
	if (typeof op.removed !== "string" || typeof op.inserted !== "string") {
		throw new Error("Invalid change text");
	}
}

/** Apply replacements in ascending old-document coordinates and verify removed text exactly. */
export function applyChangeOps(before: string, ops: ChangeOp[]): string {
	const parts: string[] = [];
	let cursor = 0;
	let previousEnd = 0;
	for (const op of ops) {
		validateOp(op);
		if (op.start < cursor || op.start < previousEnd || op.end > before.length) {
			throw new Error("Overlapping or out-of-range change offsets");
		}
		if (before.slice(op.start, op.end) !== op.removed) {
			throw new Error("Change record does not match its source state");
		}
		parts.push(before.slice(cursor, op.start), op.inserted);
		cursor = op.end;
		previousEnd = op.end;
	}
	parts.push(before.slice(cursor));
	return parts.join("");
}

export function validateChangeOps(ops: ChangeOp[]): boolean {
	if (!Array.isArray(ops)) return false;
	let previousEnd = 0;
	for (const op of ops) {
		try {
			validateOp(op);
		} catch {
			return false;
		}
		if (op.start < previousEnd) return false;
		previousEnd = op.end;
	}
	return true;
}
