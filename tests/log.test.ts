import assert from "node:assert/strict";
import test from "node:test";
import { computeChangeOps } from "../diff";
import { logHeader, parseLog, reconstructAt, reconstructLatest, serializeEntry } from "../log";
import type { ChangeEntry, TrackedRecord } from "../types";

const record: TrackedRecord = {
	id: "record-id",
	sourcePath: "Folder/Note.md",
	logPath: "Tracked Changes/Note--record-id.md",
	baseline: "first line\nsecond line\n",
	baselineAt: "2026-01-01T00:00:00.000Z",
	createdAt: "2026-01-01T00:00:00.000Z",
	enrolled: true,
	deleted: false,
};

function entry(id: string, before: string, after: string, at: string): ChangeEntry {
	return { v: 1, id, at, source: record.sourcePath, ops: computeChangeOps(before, after) };
}

test("append-only serialized entries parse and reconstruct every timestamp", () => {
	const first = entry("one", record.baseline, "first line\nsecond line changed\n", "2026-01-01T01:00:00.000Z");
	const second = entry("two", "first line\nsecond line changed\n", "first line\nnew middle\nsecond line changed\n", "2026-01-01T02:00:00.000Z");
	const markdown = logHeader(record) + serializeEntry(first) + serializeEntry(second);
	const parsed = parseLog(markdown);
	assert.deepEqual(parsed.errors, []);
	assert.equal(parsed.entries.length, 2);
	assert.equal(reconstructAt(record.baseline, parsed.entries, 0), "first line\nsecond line changed\n");
	assert.equal(reconstructLatest(record.baseline, parsed.entries), "first line\nnew middle\nsecond line changed\n");
	assert.ok(markdown.indexOf("Entry ID") < markdown.lastIndexOf("Entry ID"));
	assert.ok(markdown.endsWith("```\n"));
});

test("duplicate IDs are ignored rather than applied twice", () => {
	const first = entry("stable", record.baseline, "first line\nsecond line!\n", "2026-01-01T01:00:00.000Z");
	const parsed = parseLog(logHeader(record) + serializeEntry(first) + serializeEntry(first));
	assert.equal(parsed.entries.length, 1);
	assert.match(parsed.errors.join(" "), /Duplicate entry ID/);
	assert.equal(reconstructLatest(record.baseline, parsed.entries), "first line\nsecond line!\n");
});

test("malformed change blocks are reported without executing content", () => {
	const parsed = parseLog(`${logHeader(record)}\n\`\`\`tracked-change\nnot-json\n\`\`\`\n`);
	assert.equal(parsed.entries.length, 0);
	assert.equal(parsed.errors.length, 1);
});

test("cross-note paste metadata survives serialization without changing reconstruction", () => {
	const after = "first line\nsecond line\n\nA paragraph from another chapter.\n";
	const pasted = entry("paste-one", record.baseline, after, "2026-01-01T03:00:00.000Z");
	pasted.paste = {
		kind: "cross-note-paste",
		sourceRecordId: "source-record",
		sourcePath: "Chapters/Chapter 2.md",
		matchedBy: "recent-copy",
	};
	const serialized = serializeEntry(pasted);
	assert.match(serialized, /Entry type:\*\* Cross-note paste/);
	assert.match(serialized, /Chapters\/Chapter 2.md/);
	const parsed = parseLog(logHeader(record) + serialized);
	assert.deepEqual(parsed.errors, []);
	assert.equal(parsed.entries[0].paste?.sourceRecordId, "source-record");
	assert.equal(reconstructLatest(record.baseline, parsed.entries), after);
});

test("ambiguous exact matches remain explicitly ambiguous in persisted metadata", () => {
	const pasted = entry("paste-two", record.baseline, record.baseline + "shared paragraph\n", "2026-01-01T04:00:00.000Z");
	pasted.paste = {
		kind: "cross-note-paste",
		sourceRecordId: null,
		sourcePath: "Multiple tracked notes: A.md, B.md",
		matchedBy: "exact-content",
	};
	const parsed = parseLog(serializeEntry(pasted));
	assert.equal(parsed.entries[0].paste?.sourceRecordId, null);
	assert.equal(parsed.entries[0].paste?.matchedBy, "exact-content");
});

test("a log never needs a full snapshot per entry", () => {
	const first = entry("one", record.baseline, record.baseline + "third line\n", "2026-01-01T01:00:00.000Z");
	const second = entry("two", record.baseline + "third line\n", record.baseline + "third line\nfourth\n", "2026-01-01T02:00:00.000Z");
	const serialized = serializeEntry(first) + serializeEntry(second);
	assert.ok(!serialized.includes("first line\\nsecond line\\nthird line\\nfourth"));
	assert.ok(serialized.includes("third line"));
	assert.ok(serialized.includes("fourth"));
});
