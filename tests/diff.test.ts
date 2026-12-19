import assert from "node:assert/strict";
import test from "node:test";
import { applyChangeOps, computeChangeOps } from "../diff";
import { changedCharacterCount } from "../types";

function roundTrip(before: string, after: string): void {
	const ops = computeChangeOps(before, after);
	assert.equal(applyChangeOps(before, ops), after);
	for (const op of ops) assert.equal(before.slice(op.start, op.end), op.removed);
}

test("ordinary insertions, replacements, and deletions round-trip", () => {
	roundTrip("alpha beta gamma", "alpha new beta gamma!");
	roundTrip("alpha beta gamma", "alpha gamma");
	roundTrip("alpha", "alpha beta");
	roundTrip("", "a new note\n");
	roundTrip("delete everything", "");
	roundTrip("same", "same");
});

test("multiline and Unicode edits preserve exact UTF-16 offsets", () => {
	roundTrip("# Title\n\nA 😀 and café.\nLast line\n", "# Title\n\nA 😃 and café.\nAdded line\nLast line\n");
	roundTrip("甲\n乙\n丙\n", "甲\n乙 changed\n丙\n丁\n");
});

test("multiple separated edits produce independently validated operations", () => {
	const before = "one two three four five six seven eight nine ten";
	const after = "one 2 three four 5 six seven 8 nine ten";
	const ops = computeChangeOps(before, after);
	assert.ok(ops.length >= 3);
	assert.equal(applyChangeOps(before, ops), after);
});

test("deterministic varied documents round-trip", () => {
	let seed = 123456789;
	const random = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 0x100000000;
	};
	const alphabet = ["a", "b", "c", " ", "\n", "😀", "é", "#"];
	for (let iteration = 0; iteration < 150; iteration++) {
		let before = "";
		let after = "";
		const beforeLength = Math.floor(random() * 100);
		const afterLength = Math.floor(random() * 100);
		for (let i = 0; i < beforeLength; i++) before += alphabet[Math.floor(random() * alphabet.length)];
		for (let i = 0; i < afterLength; i++) after += alphabet[Math.floor(random() * alphabet.length)];
		if (iteration % 3 === 0) after = before.slice(0, 20) + after + before.slice(20);
		roundTrip(before, after);
	}
});

test("change threshold counts inserted and deleted Unicode characters", () => {
	const ops = computeChangeOps("a😀b", "a😃xyb");
	assert.equal(applyChangeOps("a😀b", ops), "a😃xyb");
	assert.ok(changedCharacterCount(ops) >= 3);
});

test("a mismatched or out-of-range record fails closed", () => {
	assert.throws(() => applyChangeOps("abc", [{ start: 0, end: 1, removed: "z", inserted: "x" }]));
	assert.throws(() => applyChangeOps("abc", [{ start: 0, end: 99, removed: "abc", inserted: "x" }]));
});
