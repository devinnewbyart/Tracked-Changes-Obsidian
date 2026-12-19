import esbuild from "esbuild";
import process from "process";
import { builtinModules, createRequire } from "node:module";

const require = createRequire(import.meta.url);
const production = process.argv[2] === "production";
const context = await esbuild.context({
	banner: {
		js: `/* Tracked Changes — bundled with esbuild. Source is included in the source archive. */
/**
 * Bundled dependency: Diff Match and Patch
 * Copyright 2018 The diff-match-patch Authors.
 * https://github.com/google/diff-match-patch
 * Licensed under the Apache License, Version 2.0.
 * See THIRD_PARTY_NOTICES.md for the full license text.
 */`,
	},
	entryPoints: ["main.ts"],
	bundle: true,
	external: [
		"obsidian",
		"electron",
		"@codemirror/autocomplete",
		"@codemirror/collab",
		"@codemirror/commands",
		"@codemirror/language",
		"@codemirror/lint",
		"@codemirror/search",
		"@codemirror/state",
		"@codemirror/view",
		"@lezer/common",
		"@lezer/highlight",
		"@lezer/lr",
		...builtinModules,
		...builtinModules.map((name) => `node:${name}`),
	],
	format: "cjs",
	target: "es2020",
	logLevel: "info",
	legalComments: "inline",
	sourcemap: production ? false : "inline",
	treeShaking: true,
	plugins: [
		{
			name: "resolve-diff-match-patch",
			setup(build) {
				build.onResolve({ filter: /^diff-match-patch(?:\/index\.js)?$/ }, () => ({
					path: require.resolve("diff-match-patch/index.js"),
				}));
			},
		},
	],
	outfile: "main.js",
});

if (production) {
	await context.rebuild();
	await context.dispose();
} else {
	await context.watch();
}
