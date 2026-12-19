# Publishing Tracked Changes to GitHub and the Obsidian Community directory

This guide is for **Tracked Changes 1.1.4**. It assumes you already have GitHub and Obsidian accounts. It does not publish anything on your behalf.

Throughout this guide:

- `<owner>` means your GitHub username or organization name.
- `<repository>` means the repository name you choose.
- `<owner>/<repository>` is the repository’s full GitHub identifier.
- Use the exact tag **`1.1.4`**, without a leading `v`.

Official references:

- [Obsidian: Submit your plugin](https://docs.obsidian.md/plugins/releasing/submit-plugin)
- [Obsidian: Submission requirements for plugins](https://docs.obsidian.md/community-directory/submission-requirements-for-plugins)
- [Obsidian: Plugin guidelines](https://docs.obsidian.md/plugins/releasing/guidelines)
- [Obsidian: Developer policies](https://docs.obsidian.md/Developer+policies)
- [GitHub: Managing releases in a repository](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)

## 1. Files supplied for publication

The source archive contains the complete project, including TypeScript sources, tests, build configuration, README, and MIT LICENSE.

The three individual production assets are:

- `main.js` — bundled executable plugin code.
- `manifest.json` — plugin identity, version, description, author, and compatibility metadata.
- `styles.css` — settings and Changes-view styling.

Upload those three files to the GitHub release **as three separate binary attachments**. A ZIP containing them is not a substitute. Obsidian downloads the individual assets from the release whose tag exactly matches the version in the repository’s root `manifest.json`.

Also attach `THIRD_PARTY_NOTICES.md` so recipients receive the bundled dependency’s full Apache 2.0 license text. This is an additional attribution file, not a substitute for any required asset.

The ready-to-install ZIP is for manual installation. It is optional as an extra release attachment and is not required for Community submission.

## 2. Final local preflight checks

Before creating the public release, use a disposable test vault and verify the build you intend to publish.

1. Extract the source archive.
2. Open a terminal in the extracted project directory.
3. Install the locked dependencies and run the checks:

   ```sh
   npm ci
   npm run lint
   npm test
   npm run build
   ```

4. Confirm that these versions all agree:
   - `manifest.json`: `1.1.4`
   - `package.json`: `1.1.4`
   - the root package entry in `package-lock.json`: `1.1.4`
   - `versions.json`: contains a `1.1.4` entry mapped to `1.7.2`
5. Confirm that `manifest.json` contains:

   ```json
   {
     "id": "tracked-changes",
     "name": "Tracked Changes",
     "version": "1.1.4",
     "minAppVersion": "1.7.2",
     "author": "Devin Newby",
     "authorUrl": "https://github.com/devinnewbyart",
     "isDesktopOnly": false
   }
   ```

   The actual file also contains the description; the abbreviated object above is only a checklist.
6. Copy the newly built `main.js`, plus `manifest.json` and `styles.css`, into a test vault at:

   ```text
   <test-vault>/.obsidian/plugins/tracked-changes/
   ```

7. Restart Obsidian or reload plugins and enable **Tracked Changes**.
8. Check at minimum:
   - The plugin enables without a console error.
   - The author appears as **Devin Newby** where Obsidian displays manifest metadata.
   - Opening history produces a tab titled exactly **Changes**.
   - The note selector inside the Changes view still identifies the selected note.
   - Existing records still open after updating from 1.1.0.
   - A small test edit is appended and reconstructs correctly.
   - Source and log renaming still behave as documented.
9. Run the full manual checklist in `README.md` if you have not already tested 1.1.0 in your actual Obsidian environment.

Do not delete `data.json` or the `Tracked Changes` log folder when upgrading an existing installation. Those contain the baselines and operation history.

## 3. Create the GitHub repository

1. Sign in to GitHub.
2. Open [https://github.com/new](https://github.com/new).
3. Select the owner account that should own and maintain the plugin.
4. Enter the repository name you want to use. Do not assume that a name chosen in this guide exists; the examples below deliberately use `<repository>`.
5. Add a short repository description, such as the manifest description.
6. Set the repository to **Public**. Obsidian’s reviewers and users must be able to access the source and releases.
7. If you will upload the supplied source files, do not initialize the repository with a second README, `.gitignore`, or license. The supplied project already contains all three.
8. Click **Create repository**.

Keep the plugin ID `tracked-changes` unchanged even if the repository has a different name. The repository name and plugin ID do not have to match.

## 4. Publish the source to the repository

Choose either the browser method or the Git command-line method.

### Option A: Upload through the GitHub website

1. Extract `tracked-changes-source.zip` locally.
2. Open the extracted project folder. The files must not remain inside an extra nested `tracked-changes-source` directory when uploaded.
3. In the new repository, click **Add file → Upload files**.
4. Upload the project’s root files and the `tests` directory. Include:
   - `README.md`
   - `LICENSE`
   - `manifest.json`
   - `versions.json`
   - `package.json`
   - `package-lock.json`
   - `tsconfig.json`
   - `esbuild.config.mjs`
   - `eslint.config.mjs`
   - `.gitignore`
   - all `.ts` source files
   - `styles.css`
   - `tests/` and its test files
   - `PUBLISHING.md`
   - `THIRD_PARTY_NOTICES.md`
5. You may include the built `main.js`, but the release attachment is still mandatory. The supplied `.gitignore` ignores `main.js` for normal Git workflows because it is a build artifact.
6. Scroll to the commit section.
7. Enter a commit message such as `Publish Tracked Changes 1.1.4 source`.
8. Commit directly to the default branch.
9. Open the repository root and verify that `manifest.json`, `README.md`, and `LICENSE` are at the top level—not inside a nested folder.

### Option B: Push with Git

From the extracted source project directory:

```sh
git init
git add .
git commit -m "Publish Tracked Changes 1.1.4 source"
git branch -M main
git remote add origin https://github.com/<owner>/<repository>.git
git push -u origin main
```

If Git reports that the remote repository already has commits, stop and reconcile the histories rather than force-pushing over them. If you use SSH, replace the remote URL with your repository’s SSH URL.

Confirm on GitHub that the default branch contains the current root `manifest.json`. The Community directory reads the manifest at the HEAD of that branch when you submit.

## 5. Configure the repository for users and reviewers

1. Open the repository’s **Settings → General → Features**.
2. Enable **Issues** so users can report bugs and request features.
3. Confirm that the repository is public.
4. Confirm that the root README explains the plugin’s purpose, installation, usage, build commands, limitations, and testing.
5. Confirm that GitHub recognizes the root `LICENSE` as MIT.
6. Optionally add topics such as `obsidian`, `obsidian-plugin`, `change-history`, and `versioning`.
7. Do not add a `fundingUrl` to the manifest unless it points to a genuine financial-support service.

## 6. Create the 1.1.4 GitHub release

1. Open the repository’s main page.
2. In the right-hand sidebar, click **Releases**. You can also open:

   ```text
   https://github.com/<owner>/<repository>/releases
   ```

3. Click **Draft a new release**.
4. Click **Choose a tag**.
5. Type exactly:

   ```text
   1.1.4
   ```

6. Choose **Create new tag: 1.1.4 on publish**.
7. Set the target to the default branch containing the verified source.
8. Use `1.1.4` as the release title for clarity. Obsidian does not use the release title functionally, but an exact version title avoids ambiguity.
9. Paste the following into the release description and adjust only if you have actually performed additional testing:

   ````markdown
   ## Tracked Changes 1.1.4

   - Fixed insertion, deletion, and cross-note-paste color pickers not changing rendered highlights.
   - Applied selected colors directly to every open Changes view, so existing entries update immediately.
   - Applied saved colors whenever a Changes view renders, including newly created tracked notes and popout windows.
   - Preserved existing history records, log associations, the `tracked-changes` plugin ID, and the Obsidian 1.7.2 minimum version.
   - Official Obsidian lint, 17 automated tests, the production build, and targeted compiled-path and Chromium color checks pass.

   Existing tracked-note records, log associations, and the `tracked-changes` plugin ID are preserved.

   ### Installation from the Community directory

   After the plugin is accepted, install **Tracked Changes** from Obsidian’s Community plugins browser.

   ### Manual installation

   Download `main.js`, `manifest.json`, and `styles.css` individually and place them together in:

   ```text
   <your-vault>/.obsidian/plugins/tracked-changes/
   ```

   Reload Obsidian or its plugins, then enable **Tracked Changes**. Alternatively, extract the optional ready-to-install ZIP into the vault’s `.obsidian/plugins/` directory.

   ### Compatibility

   Requires Obsidian 1.7.2 or newer.
   ````

10. Under **Attach binaries**, upload these four files separately:
    - `main.js`
    - `manifest.json`
    - `styles.css`
    - `THIRD_PARTY_NOTICES.md` for the bundled dependency’s license attribution
11. Optionally attach `tracked-changes-plugin.zip` for convenient manual installation. Keep the three required individual files as well.
12. Do not rely only on GitHub’s automatically generated **Source code (zip)** and **Source code (tar.gz)** assets. Those do not replace the required production attachments.
13. Leave **Set as a pre-release** unchecked for the public 1.1.4 release.
14. Click **Publish release**.

## 7. Verify the published release before submission

Open the release page and check every item:

1. The tag is exactly `1.1.4`, not `v1.1.4` or `1.1`.
2. The release is published, not still a draft.
3. `main.js`, `manifest.json`, and `styles.css` appear as separate downloadable assets.
4. Download each asset and compare it with the supplied production file.
5. Open the release’s `manifest.json` attachment and verify that its version is `1.1.4` and its ID is `tracked-changes`.
6. Open the repository’s root `manifest.json` on the default branch and verify the same version and ID.
7. Confirm that `main.js` is the production bundle, not the TypeScript source or an HTML error page.
8. Confirm that the repository has a public README and LICENSE.

The expected asset URL pattern is:

```text
https://github.com/<owner>/<repository>/releases/download/1.1.4/main.js
https://github.com/<owner>/<repository>/releases/download/1.1.4/manifest.json
https://github.com/<owner>/<repository>/releases/download/1.1.4/styles.css
```

You do not need to construct those URLs for Obsidian; they are listed only to help diagnose missing or mismatched assets.

## 8. Submit through the Obsidian Community directory

The current official process uses the Community directory website. A manual edit of `community-plugins.json` and a pull request to `obsidianmd/obsidian-releases` are not the procedure described by the current submission guide.

1. Open [https://community.obsidian.md](https://community.obsidian.md).
2. Sign in with your existing Obsidian account.
3. Open your profile or account settings and link your GitHub account. This allows the directory to verify that you control the repository.
4. Choose the option to add or submit a plugin.
5. Select or enter `<owner>/<repository>` exactly as it appears on GitHub.
6. Review the information imported from the root `manifest.json`:
   - ID: `tracked-changes`
   - Name: `Tracked Changes`
   - Version: `1.1.4`
   - Author: `Devin Newby`
   - Description: the manifest description
7. Review the directory’s submission form and policy confirmations. Complete every required acknowledgement truthfully.
8. Submit the plugin.
9. Save the submission URL or confirmation details so you can return to review feedback.

The directory reads `manifest.json` from the HEAD of the repository’s default branch. The plugin ID must be unique and cannot contain `obsidian`. The release created above is still required: when users install the plugin, Obsidian downloads the production assets from the GitHub release whose tag matches the manifest version.

## 9. Handle automated review and human feedback

1. Check the Community directory submission for automated validation results.
2. Correct every reported error in the repository.
3. If the fix changes plugin code or release metadata:
   - Increment the semantic version in `manifest.json`, `package.json`, and `package-lock.json`.
   - Add the new version and minimum app version to `versions.json`.
   - Run `npm test` and `npm run build`.
   - Commit and push the changes.
   - Create a new GitHub release whose tag exactly matches the new manifest version.
   - Attach the newly built `main.js`, `manifest.json`, and `styles.css` individually.
4. Return to the existing submission and request or trigger revalidation using the controls it provides. Do not create duplicate submissions unless Obsidian explicitly instructs you to do so.
5. If a reviewer asks for clarification, explain the storage and recovery model honestly. In particular, cross-note paste attribution is inference from recent copy context and exact-content matching, not proof of clipboard provenance.
6. Wait for required automated errors and human-review requests to be resolved. Saving or publishing a submission description does not itself make the plugin installable from within Obsidian.

## 10. Publish future updates after acceptance

You submit the plugin to the directory only once. For later versions:

1. Update the semantic version in `manifest.json`, `package.json`, and `package-lock.json`.
2. Add the version to `versions.json` with the correct minimum Obsidian version.
3. Update `README.md` and release notes as needed.
4. Run:

   ```sh
   npm ci
   npm run lint
   npm test
   npm run build
   ```

5. Commit and push the source and manifest to the default branch.
6. Create a GitHub release with a tag exactly equal to the new manifest version.
7. Attach the three individual production assets again.
8. Publish the release.

Obsidian uses the repository manifest to determine the latest version and retrieves the actual plugin files from the matching GitHub release. `versions.json` helps users on older Obsidian versions receive a compatible plugin release.

## 11. Troubleshooting checklist

### Obsidian cannot find or install the release

- Check for a `v` prefix or another tag/version mismatch.
- Confirm that the release is published rather than a draft.
- Confirm that the root manifest on the default branch has the same version as the release tag.
- Confirm that the assets are individual files, not only a ZIP.

### The directory shows old metadata

- Push the corrected root `manifest.json` to the default branch.
- If the version changed, publish the matching new release.
- Recheck that you edited the source project’s manifest, not only a downloaded release attachment.

### The repository fails initial validation

- Make the repository public.
- Put `README.md`, `LICENSE`, and `manifest.json` in the repository root.
- Enable Issues.
- Verify that your linked GitHub account owns the repository or that you have the organization permissions required by the directory.
- Check the plugin ID and name for conflicts reported by the directory.

### Manual installation works but Community installation fails

- Compare the manually installed files byte-for-byte with the release attachments.
- Rebuild `main.js` from the exact source commit being reviewed.
- Ensure the release assets are not nested inside another archive and are not HTML download pages.

### Updating an existing test installation

Replace only `main.js`, `manifest.json`, and `styles.css`. Keep `data.json` and all tracked-change logs. Reload the plugin and verify old records before editing novel notes.
