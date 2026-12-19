import assert from "node:assert/strict";
import test from "node:test";
import { isPathInside, resolveAutoEnrollment } from "../types";

test("folder paths include nested descendants but not similarly prefixed siblings", () => {
	assert.equal(isPathInside("Parent/Sub/Note.md", "Parent"), true);
	assert.equal(isPathInside("ParentOther/Note.md", "Parent"), false);
	assert.equal(isPathInside("Anywhere/Note.md", "/"), true);
});

test("recursive selection and note exclusions resolve correctly", () => {
	const selected = ["Parent"];
	assert.equal(resolveAutoEnrollment("Parent/A.md", selected, [], []), true);
	assert.equal(resolveAutoEnrollment("Parent/Sub/B.md", selected, [], []), true);
	assert.equal(resolveAutoEnrollment("Parent/Sub/B.md", selected, [], ["Parent/Sub/B.md"]), false);
	assert.equal(resolveAutoEnrollment("Elsewhere/C.md", selected, [], []), false);
});

test("a subfolder exclusion wins over its parent selection", () => {
	assert.equal(resolveAutoEnrollment("Parent/Sub/B.md", ["Parent"], ["Parent/Sub"], []), false);
	assert.equal(resolveAutoEnrollment("Parent/A.md", ["Parent"], ["Parent/Sub"], []), true);
});

test("a deeper selection can override a broad exclusion", () => {
	assert.equal(resolveAutoEnrollment("Parent/Sub/Deep/C.md", ["Parent", "Parent/Sub/Deep"], ["Parent/Sub"], []), true);
	assert.equal(resolveAutoEnrollment("Parent/Sub/B.md", ["Parent", "Parent/Sub/Deep"], ["Parent/Sub"], []), false);
});

test("root deselection and later nested selection remain deterministic", () => {
	assert.equal(resolveAutoEnrollment("Parent/A.md", [], ["/"], []), false);
	assert.equal(resolveAutoEnrollment("Parent/A.md", ["Parent"], ["/"], []), true);
});
