# Tracked Changes

> [!NOTE]
> **A (hopefully) simple guide to using Tracked Changes**
>
> 📝 For writers, editors, students, and anyone who works with notes and wants to evaluate their notes' progress/changes

**Plugin version:** 1.1.4  
**Works with:** Obsidian 1.7.2 or newer  
**Author:** [Devin N](https://github.com/devinnewbyart)

> [!NOTE]
> What and Why: A Letter from the Developer (you can skip if you want :( )
> 
> In a world where writers now have to prove that we've actually written something ourselves, comes this plug in. I'm not sure why, but Obsidian doesn't have a native plugin for this, and I wasn't able to find one in the Community Plugins, so I made this one!
> 
> Very simply, Tracked Changes...well, it tracks the changes of the notes (or folders of notes) that you choose. It also has customizable settings! Neato! Also, it is completely offline and local, meaning that the plugin does *not* upload what you type to some database or something. Sure, I'm a stranger, and I could just be saying that, but I put my full government name as the author, so idk...just trust me, bro!
>  
> I should explain how it works so you know what I mean by "local" and offline. For each note you select to be tracked, a 'history note' is created in a separate folder inside your vault. There is one, singular history note per note you want tracked. Once created, the two are linked, meaning that you can rename your note, move it somewhere else (within your vault), or both, and the history note will still track that one note. Like all of the notes in your Vault, these history notes sit only on your computer. They are not created or stored in a database/on a server.
> 
> One thing to note, while you absolutely can open the history notes to see the entries for yourself, I created a viewer that is specifically made to be more readable and user-friendly!
> 
> Look, I'm not a professional programmer, so there are some little quirks, despite my countless days and mental breakdowns of developing this thing. The biggest one is that the Changes viewer does not auto-refresh. What this means is that if your Changes window is open, you have to click the refresh icon in order for new changes to appear. This includes:
> * If you just typed something in a note that's being tracked but don't see the changes in the Changes viewer, you need to hit the refresh button in the viewer
> 
> For 99.9999% of people, this is totally fine, as the only time you'd really notice this is if you're obsessively looking at each tracked change to see if it shows up (as I did while building and testing this plugin).
> 
> Finally, this plugin is about as "low-weight" as it comes in terms of the local tracked changes notes that it makes. I made this plugin as I work on typing a novel. While I was worried about the potential file size at first, based upon my estimation, assuming 100,000 word novel with 50% of the novel's words/characters changed in the editing phase with highly detailed tracked changes settings, the history for the entire novel would be between 10.1-14.5 MB.
> 
> Okay, that's it for me. I'll leave you to continue on your journey reading all of the documentation below. If you're thinking "jeez, this thing is looooong," then just imagine how it felt to type it! 
> 
> Cheers,
> 
> Deivn

## Contents

- [What is Tracked Changes?](#-what-is-tracked-changes)
- [Install the plugin](#-install-the-plugin)
- [Your first tracked note](#-your-first-tracked-note)
- [Choose notes and folders](#-choose-notes-and-folders)
- [How everyday tracking works](#-how-everyday-tracking-works)
- [Explore the Changes viewer](#-explore-the-changes-viewer)
- [Highlight colors](#-highlight-colors)
- [Pastes from other tracked notes](#-pastes-from-other-tracked-notes)
- [History notes and where they live](#-history-notes-and-where-they-live)
- [Rename, move, or delete a note](#-rename-move-or-delete-a-note)
- [Stop tracking or delete history](#-stop-tracking-or-delete-history)
- [Settings reference](#-settings-reference)
- [Back up your history](#-back-up-your-history)
- [Things the plugin cannot know](#-things-the-plugin-cannot-know)
- [Troubleshooting](#-troubleshooting)
- [Common questions](#-common-questions)
- [Useful ways to work](#-useful-ways-to-work)
- [Quick reference](#-quick-reference)

## What is Tracked Changes?

Tracked Changes is a plugin that allows you to see timestamped changes of selected notes with customizable settings so that you only capture as much as you need.

It is useful for:
- Tracking you progress in writing and revising a novel
- Comparing drafts of an article or report
- Having a digital "paper trail" to show authorship and refute AI writing allegations (great for authors who hope to publish their work)
- Trying out a rewrite while being able to see earlier versions
- Following the development of project/project files, meeting notes, policies, proposals, or other important work product
- Finding when a sentence, section, or piece of information changed

### What the plugin creates

For each note you choose to be tracked, the plugin creates **one Markdown history note**. New changes are added to the end of that history note. It does not create a separate history file for every edit.

| Your work | Tracked Changes keeps |
|---|---|
| Your original note | Your normal writing, which you continue to edit |
| One history note | A growing list of timestamped changes |
| One starting copy | The note’s contents when tracking began |
| The Changes viewer | A readable way to explore the saved history |

### What it does not do

Tracked Changes does *not*:
- Track every note automatically. You choose what to track.
- Recover changes made *before* tracking began
- Replace a full backup of your vault
- Track attachments such as images or PDFs. It tracks Markdown notes.
- Need an online account or service. History is stored in your vault and the plugin’s local settings.

## Install the plugin

### Option A: Install from Community plugins

1. Open **Settings** in Obsidian
2. Select **Community plugins**
3. Turn on Community plugins if Obsidian asks you to do so
4. Select **Browse**
5. Search for **Tracked Changes**
6. Select **Install**
7. Select **Enable**
8. Open **Settings → Tracked Changes**

### Option B: Install manually

1. Download `tracked-changes-plugin.zip`
2. Extract the ZIP file
3. Open your vault’s folder on your computer
4. Open the `.obsidian` folder, then open `plugins`
   - If there is no `plugins` folder, create one
   - `.obsidian` may be hidden, so before you create a `plugins` folder, be sure to see if hidden files are turned on
5. Copy the extracted `tracked-changes` folder into `plugins`
6. Check that the files are arranged like this:

   ```text
   Your vault
   └── .obsidian
       └── plugins
           └── tracked-changes
               ├── main.js
               ├── manifest.json
               └── styles.css
   ```

7. Restart Obsidian, or turn Community plugins off and on again.
8. Open **Settings → Community plugins**.
9. Find **Tracked Changes** and turn it on.

### Update an existing installation

If you installed through Community plugins, use Obsidian’s normal update button.

For a manual update, replace `main.js`, `manifest.json`, and `styles.css` with the newer versions.

> [!CAUTION]
> Keep your history
>
> Do not delete `data.json` or your history folder while updating. They contain your starting copies and saved changes.

## Testing your first tracked note

1. Create a test note called `Tracking practice`
2. Add a few sentences
3. Open **Settings → Tracked Changes**
4. Under **Notes and folders**, find `Tracking practice`
5. Click the checkbox next to it
6. Return to the note and type a new sentence
7. Pause for about 10 seconds
8. Select the Tracked Changes ribbon icon, which looks like a small history clock (or open up the plugins settings and scroll until you see your note with a "Open history" button)
9. Choose the history for `Tracking practice` in the dropdown box if not already selected
10. Explore the newest entry in the **Changes** viewer (note: if you started tracking from a blank note, the box will be empty. You will need to click "Newer" to see the changes)

You should see your complete note with the new sentence highlighted.

> [!tip]
> You still see nothing after following the instructions above?
>
> Some of those small edits may still be waiting. Use **Settings → Tracked Changes → Pending changes**, or run **Flush all pending tracked changes** from the command palette. [How everyday tracking works](#-how-everyday-tracking-works) explains why.

## Choose notes and folders

Open **Settings → Tracked Changes → Notes and folders**.

Only the notes and folders that you manually select will be tracked!

### Track only specific, individual notes

Find the note in the tree and click its checkbox.

### Track a folder and everything inside it

Click the folder’s checkbox.

The plugin tracks:

- All Markdown notes currently inside the folder
- Notes nested into the selected folder
- Any new notes added to the folder in the future

### Understand the checkbox states

| Checkbox | Meaning |
|---|---|
| ☑ Checked | This note, or everything in this folder, is selected |
| ◨ Dash | Some items inside the folder are selected, but not everything |
| ☐ Empty | This note or folder is not selected |

### Exceptions inside a selected folder

After selecting a folder, you can turn off individual notes or subfolders.

Selecting a folder again clears the exceptions beneath it and selects the whole folder. Selecting a deeper folder can also bring back part of a previously excluded area.

> [!note]
> Moving a selected note
>
> Once a note is being tracked, it will continue to be tracked even if you move it, rename it, or both! Ain't that neat?


### Other ways to start or stop tracking

You can also:

- Right-click a Markdown note and use its Tracked Changes menu items
- Run **Track active note** from the command palette
- Run **Stop tracking active note** to stop recording new changes
- Select **Track active note** in the plugin settings

Stopping tracking keeps the existing history available.

## How everyday tracking works

Once a note is selected to be tracked, just type normally. The plugin will notice your edits, wait for a natural pause, and then add a new timestamped entry to the note’s history with those edits.

### Why edits are grouped

Logging every single keystroke into its own entry would result in a very long document being created. Grouping combines nearby edits into more useful (and "lower weight") chunks.

The default settings are:

| Setting | Default | Plain-language meaning |
|---|---:|---|
| Inactivity delay | 10 seconds | Save the group after you stop editing for this long |
| Maximum group duration | 30 seconds | Save a group during continuous editing once it reaches this age |
| Minimum changed characters | 5 | Let small edits collect before making an entry on their own |

### A small edit may wait

The last setting above handles situations where you are only changing something like a comma, a quotation mark, or some other small bit of text. If the number of characters changed is less than the "Minimum changed characters" setting, it will not register as a new entry until one of these things happens:

- More edits are made so that the number of changed characters is above the number you chose in the setting
- Switch notes or editing panes
- Open the note’s history
- Change tracking settings
- Stop tracking the note
- Click **Flush now** or **Flush all pending tracked changes** in the plugin's settings.

In this case, the entry’s timestamp comes from the most recent captured edit in the group.

### Three useful grouping styles
Understanding that it may be difficult to know what to put the settings at when you first start, I've created three recommended settings options based on different situations/wants.

| Style | Inactivity | Maximum group | Minimum characters | Best for |
|---|---:|---:|---:|---|
| Detailed | 5 seconds | 20 seconds | 1 | Careful editing and many small comparison points |
| Balanced | 10 seconds | 30 seconds | 5 | Most writing and everyday use |
| Generalized | 20 seconds | 60 seconds | 15 | Long drafting sessions with fewer history entries |

> [!tip]
> Start with Balanced
>
> You can adjust the settings later as you tinker around and learn what works best for you. If you change the settings in a note that's already being tracked, new entries with these new settings will continue to appear within the same tracked changes note.

## Explore the Changes viewer

The **Changes** viewer is how you can see the actual changes made in your note

### Open it

Using any of these methods:

- Select the history-clock ribbon icon
- Run **Open history for active note**
- Run **Choose a change history to open** and pick a note
- Right-click a tracked note and choose its history action
- Open **Settings → Tracked Changes → History logs**, then select **Open history** beside a record

Opening the viewer first finishes any pending edit group for that note, so you can inspect the latest work.

### Choose a note

Use the note dropdown near the top of the viewer to select one of your notes with a saved history (including notes whose tracking you've stopped and deleted notes that you were tracking prior to deleting).

### Move through time

Each committed group has a timestamp. Use:

- The **timestamp drop-down** to jump directly to an entry
- **Older** to move to an earlier entry
- **Newer** to move toward the latest entry

The newest entry is selected by default. Cross-note pastes are labeled in the timestamp list.

### Choose a viewing mode

| Mode | What you see | Useful for |
|---|---|---|
| **After change** | The complete note as it was after the selected entry, with inserted text highlighted | Seeing the result of an edit |
| **Before change** | The complete note as it was immediately before the entry, with removed text highlighted | Recovering or reviewing removed wording |
| **Inline changes** | The complete document with removed text struck through and inserted text highlighted | Comparing both versions in one place |

The viewer shows the **whole note**, not just a few surrounding lines. This makes it easier to understand an edit in its original context.

### Open the original note or history note

- **Source** opens the current original note, if it still exists
- **Change log** opens the Markdown history note
- **Open source note** appears for a recognized cross-note paste when that source note is still available

### Remember that the viewer is read-only

The viewer does not edit your note directly. If you want to restore old wording, you will need to copy and paste it into the original note manually! There's a "Copy text" button in the top-right of the Changes viewer. I feel like this is self explanatory, but if you just want certain text within a previous change, you can just highlight that part and copy-paste it. All this to say that "Copy text" copies everything within the timestamp that you're viewing.

## Highlight colors

Open **Settings → Tracked Changes → Highlight colors**.

You can choose separate colors for:

| Color control | What it represents |
|---|---|
| **Insertion** | Text added by an ordinary edit |
| **Deletion** | Text removed by an ordinary edit |
| **Cross-note paste** | Text recognized as pasted from another currently tracked note |

The default colors are green for insertions, red for deletions, and purple for cross-note pastes.

Changes take effect immediately and remain saved after restarting Obsidian.

> [!tip]
> Check your choices in both light and dark mode if you use both. A pale background with dark text is usually easier to read than a very bright or very dark highlight.

## Pastes from other tracked notes

Tracked Changes can give special treatment when you copy text from one tracked note and paste it into another. Note that this feature is one of the "quirks" of this plugin. The implementation of this feature was programmed using a simple method that may not catch *all* pieces of text pasted across notes with the limitations explaiend below.

The pasted text still goes into the destination note’s **normal history note**. It does not create a separate paste-history file. It receives its own timestamped entry so it is not mixed into an ordinary editing group.

### How the plugin recognizes a paste

It uses two clues:

1. **Recent copy context**  
   The plugin remembers a recent selection copied from a tracked note.
2. **Exact text matching**  
   If needed, it looks for the pasted text in the current contents of tracked notes.

If the note you copy from is not being tracked by the plugin, that text will not appear as a cross-note paste. Only notes currently selected for tracking are considered as possible sources. The destination note itself is not treated as the source.

### Minimum pasted-text length

The default minimum is **40 characters**. You can choose any whole number of **20 or more**.

| If the pasted text is… | The plugin… |
|---|---|
| Long enough and matched to one tracked source | Creates a cross-note paste entry with source information |
| Shorter than the minimum | Records it as an ordinary insertion |
| Found in several tracked sources | Says that the source is ambiguous instead of guessing |
| Not found in a tracked source | Records it as an ordinary insertion |

A larger minimum reduces accidental matches. A smaller minimum recognizes shorter passages but may produce more uncertain matches.

## History notes and where they live

By default, history notes are stored in a folder called **Tracked Changes** in your vault and will look something like this:

```text
Chapter 1--a1b2c3d4.md
```

- `Chapter 1` connects it to the source note.
- The ending is a unique identifier that keeps different histories distinct.

There is exactly **one history note per tracked source note** during normal use.

### What a history note contains

Each entry includes:

- The date and (local) timestamp of the change
- The source note’s path at that time
- The number of inserted and deleted characters
- The number of separate change operations
- A technical block containing the exact text needed to rebuild the document

While you can absolutely open and view these notes, it's not as pretty as the Changes viewer (which took forever to figure out), so just use that instead! I mean, you're welcome to do whatever, but that's my suggestion.

> [!warning]
> DO NOT EDIT HISTORY NOTES!
>
> I *cannot* stress this enough! For the love of God, *do not edit the history notes*! The Changes viewer (and I guess technically the entire plugin as a whole) relies on the starting copy and the complete chain of saved changes. Changing or deleting parts of a history note can make later reconstruction impossible. So if you edit it and it crashes, that's on you! You have been warned in advance!

### Move history notes to another folder

Open **Settings → Tracked Changes → Storage**, enter a new vault folder, and select **Apply and migrate**.

The plugin copies and checks the history notes before updating their stored locations. Current and former history folders are protected from being tracked as ordinary writing.

> [!NOTE]
> Rename history notes inside Obsidian
>
> If you rename or move a history note, do it inside Obsidian while Tracked Changes is enabled. This lets the plugin follow the new location.


## Rename, move, or delete a note

### Rename a tracked note

The note keeps its history and unique history ID.

If its history note still has the default automatic filename, the history filename and title follow the source rename. This means that when you rename the original note in your vault, the associated history note will update the source-name portion of its filename.

If you gave the history note a custom filename, that custom name is preserved. I guess that I would avoid changing the history note title just for purely organizational reasons, but it's your life. Go wild.

### Move a tracked note

You can move the note to another folder without losing its history. New edits continue to go to the same history note, and newer entries show the updated source path. The ONLY exception to this is if you (for whatever reason) move a source note into the Tracked Changes folder where all the history notes are created. Tracking will stop so that the plugin doesn't accidentally track its own records on an endless loop.

### Delete a tracked note

As mentioned briefly before, deleting the original note does **not** delete its history. You can still open the saved history from the settings page or history picker.

Obviously in this case though the **Source** button in the Changes viewer will be unavailable since the original file no longer exists.

If another note is later created at the same path, the plugin treats it as a new history rather than combining it with the deleted note’s past.

## Stop tracking or delete history

These are different actions.

| Action | New edits recorded? | Existing history kept? | Original note changed? |
|---|---|---|---|
| **Stop tracking** | No | Yes | No |
| **Delete history** | No | **No — permanently removed (like...GONE gone!)** | No |
| **Delete the original note** | No | Yes | Yes, the note is deleted |

### Stop tracking

Turn off the note in the selection tree or run **Stop tracking active note**.

This leaves the history available in the Changes viewer. It is the right choice when you are finished recording but may still want to inspect earlier work.

### Permanently delete a note’s history

1. Open **Settings → Tracked Changes → History logs**
2. Scroll down until you see the note's associated history record
3. Click **Delete**
4. Confirm only if you are sure

> [!CAUTION]
> History deletion is PERMANENT!
>
> It for real cannot be undone. The original note is not changed, but its saved past is removed. Back up first if there is any chance you will need it.

Deleting the record will remove the history note, its starting copy, and pending history data. It also turns off tracking for that source. An exclusion prevents a selected parent folder from immediately creating the history again.

## Settings reference
A lot of this will have been individually mentioned before, but this is a reference section for each item in the plugin's setting panel in the order it appears so that it's easier to understand.

### Notes and folders

Choose the notes and folders you want to track. Use partial selections and exclusions to control exactly what is included.

**Track active note** selects the note you are currently editing.  
**Refresh tree** updates the displayed file and folder list.

### Edit grouping

- **Inactivity delay:** how long the plugin waits after your last edit
- **Maximum group duration:** the longest a continuously growing group should wait before being saved
- **Minimum changed characters:** how small edits accumulate before committing on their own
- **Pending changes** immediately saves all pending groups, including very small ones

### Cross-note pastes

**Minimum pasted-text length** controls when the plugin tries to identify pasted text as coming from another tracked note. Enter a whole number of 20+. Once you navigate out of the text box, the change will take effect automatically!

### Highlight colors

Choose the insertion, deletion, and cross-note paste colors.

### Storage

Choose the vault folder where history notes are stored. **Apply and migrate** copies existing histories and updates their associations.

### History logs

Each record offers:

- **Open history** to explore saved changes
- **Open change log** to view the Markdown history note (again, you *can* read it, but the Changes viewer is so much prettier and easier to understand)
- **Delete** to permanently remove that record after confirmation

## Back up your history

As mentioned, Tracked Changes is a history tool, **not a complete backup system**. Include it in your normal vault backups.

A usable history needs **both** of these:

1. **The history notes**  
   Usually the `Tracked Changes` folder in your vault, or the custom folder you selected.
2. **The plugin’s settings data**  
   Usually:

   ```text
   .obsidian/plugins/tracked-changes/data.json
   ```

The settings data contains each note’s starting copy and the connection between a source note and its history note. History notes alone are not enough to rebuild every version.

> [!important]
> Check hidden folders
>
> Some backup and sync tools skip hidden configuration folders such as `.obsidian`. Confirm that your backup includes the plugin’s `data.json`, not only your visible notes.

### A simple backup routine

- Back up your vault regularly
- Before changing history storage, make an extra backup
- Before permanently deleting any history, make an extra backup
- If you synchronize between devices, allow synchronization to finish before editing the same tracked note elsewhere

Basically, make sure you have everything backed up. This isn't a recommendation based on the usability of this plugin but a very basic reminder when using any software/program (even outside of Obsidian)

## Things the plugin cannot know

There are some limits to the information available to the plugin.

### Edits made while Obsidian or the plugin was closed

The plugin cannot recover a step-by-step sequence it never saw. When it opens again, it compares the note with its last known state and records one catch-up change using the file’s modification time.

If a note was edited several times while the plugin was closed, those intermediate states are not available.

### Very recent edits during a crash

The plugin tries to save pending changes quickly and finishes them during a normal shutdown. An abrupt crash can still lose an edit that had not yet been delivered or saved.

### Missing or damaged history

If a history note or starting copy is missing, the viewer may be unable to rebuild the past. The plugin avoids inventing content when saved records do not agree.

If an active history note is missing during startup, the plugin may start a new history from the current note. That does not recover the missing earlier entries. Restore the missing files from a backup when possible.

### Simultaneous edits on several devices

Tracked Changes does not provide a special system for merging simultaneous edits from several devices. Use your normal sync service’s conflict handling and keep backups.

### Exact visual Markdown rendering

The Changes viewer is a read-only text view. It will not show images, videos, or full Markdown formatting. Its purpose is to show the document’s text and the selected changes.

### Guaranteed paste origins

Cross-note paste attribution is an informed match, not proof. See [Pastes from other tracked notes](#-pastes-from-other-tracked-notes).

## Troubleshooting

### A new edit has not appeared

Try these steps in order:

1. Wait for the amount of time you set for the inactivity delay (in Settings) and then check Changes or the History note again
2. Check whether the edit was smaller than the minimum changed-character setting
3. Run **Flush all pending tracked changes** (Command Palette) or click **Pending changes** in the plugin's Settings.
4. Confirm that the note is still selected under **Notes and folders**
5. Confirm that you edited a Markdown note, not an attachment
6. Make sure the note is not inside your "Tracked Changes" folder (or whatever you named the folder where all of your history notes are if you renamed it)

### A new note in a selected folder is not tracked

- Refresh the selection tree (this is the most likely culprit)
- Check whether that note or one of its parent folders is excluded
- Confirm that the new file is a Markdown note with the `.md` extension
- Check that its folder is genuinely selected rather than only partially selected through another branch

### A tiny comma change seems to be missing

This is normal grouping behavior. The comma remains pending until more edits arrive (to meet the "Minimum changed characters" setting that you chose, or a boundary event finishes the group (like navigating away from the actively tracked note).

Again, use **Flush all pending tracked changes** (Command Palette) or click **Pending changes** in the plugin's Settings if you want to see it immediately. Choose the recommended **Detailed** grouping style (recommended settings above) if you regularly want very small changes committed sooner.

### The Changes viewer shows an error

- Do not edit the technical blocks in the history note
- Check whether the history note was moved or renamed outside Obsidian
- Restore the history note and plugin `data.json` from a recent backup if available
- Stop and restart the plugin after restoring the files

### A history filename did not follow a source rename

Check whether the history note has a custom filename. Custom filenames are preserved on purpose.

Default automatic filenames follow source renames while keeping their unique endings.

### A cross-note paste looks like an ordinary insertion

Reason could be:

- The pasted text was shorter than the minimum length
- The source note was not currently selected for tracking
- The copied selection was not available to the plugin
- The text changed between copying and pasting
- The exact text could not be found in a tracked source

Ordinary insertions are still recorded normally.

### A paste says that several sources matched

The same text exists in more than one tracked note. The plugin marks the source as ambiguous rather than choosing one arbitrarily.

The pasted text and its timestamp are still preserved. You can also see which notes the text could be a match from.

### History was deleted but soon reappeared

Normally, confirmed deletion adds an exclusion to prevent this. If you are looking at an older restored backup or a synchronized copy from another device, your backup or sync system may have restored the removed files.

Check synchronization conflicts before deleting anything again.

### A deleted source note still appears in the history picker

This is intentional. Its saved history remains available even though the original note is gone. Use **Delete** under **History logs** only if you also want to remove that saved history permanently.

### The viewer does not show formatted notes or embedded images

This is expected. The viewer presents the full document as text so you can inspect its changes.

### Colors are difficult to read

Choose lighter or darker highlight colors under **Highlight colors**, and test them in your usual Obsidian theme. If you switch between light and dark mode, check both.

## Common questions

### Does the plugin change how I write?

No. Keep using the normal Obsidian editor. Tracked Changes works in the background after you select a note.

### Does selecting a note create a copy of it?

It creates one starting copy in the plugin’s settings data and one Markdown history note. After that, normal entries store changes rather than complete document copies.

### Can it recover the history of a note I have already been writing for months?

Only from the moment tracking begins. Earlier work is not available unless another backup or version-history tool saved it.

### Does every keystroke get a separate entry?

No. Nearby edits are grouped according to your timing and character settings. Can you imagine how large a history note would be if it logged every single keystroke as a single entry? MADNESS! CHAOS!

### Does every comma get an entry eventually?

Yes, tracked edits are not discarded because they are small. A small edit will just remain pending until more changes arrive or a flush occurs.

### Can I track my whole novel?

Yes. Select the folder containing your chapters. You can exclude research, scraps, templates, or any other subfolders and notes. That was one feature that I knew that I needed, as I am using this plugin to track all of my novel's chapter notes.

### If I'm writing a novel, can I track just one chapter?

Yes. Turn on only that chapter’s checkbox. Though as the history notes are small in file size, I recommend going wild. Track it all! Why not? Nothing's real!

### What happens if I move a tracked chapter outside its selected folder?

Its existing tracking continues. Moving a tracked note does not silently disconnect its history. Like I said, the history note and the note that its tracking are forever linked. We can all only dream to have a connection as stable and strong!

### Can I stop tracking without losing the past?

Yes. Stop tracking the note. The history note is just that. A note. While Tracked Changes appends to the end of the history notes, it does not delete lines. It's either adding a new logged change or deleting the entire note (if you choose to do that). The history note will remain available until you delete it.

### Does deleting history delete the original note?

No. The original note remains unchanged. Only its saved history is permanently removed. Again, the history note is its own separate note. 

### Does deleting the original note delete its history?

No. The saved history remains available. Same thing as the previous question. It's its own separate note.

### Can I edit the Changes viewer?

No. It is read-only. Copy any wording you need back into the original note.

### Are cross-note pastes stored in a separate file?

No. They are dedicated entries in the destination note’s existing history note and appear in the same timeline as ordinary edits.

### Can I use my own filenames for history notes?

Yes. Rename them inside Obsidian **while the plugin is enabled**. Custom filenames are preserved when the source note is renamed later.

### Can I turn off cross-note paste highlighting?

There is no separate on/off switch for detection. Raising the minimum pasted-text length makes detection less frequent. All edits continue to be tracked regardless. So for example, if you *did* want to remove the functionality, just set the "Minimum pasted-text length" setting to some obscenely large number! Problem solved! 

### Does disabling the plugin erase its history?

Disabling or stopping tracking is not the same as using the permanent **Delete** action. Still though, back up both the history notes and plugin data before uninstalling anything or making large configuration changes.

### Can I read history notes without the viewer?

Yes. They are ordinary Markdown notes containing readable timestamps and technical change records. The Changes viewer is the easiest way to see reconstructed documents. Also, it took a lot of time to figure out how to make it, so maybe just use the Changes viewer as a favor to me!

### Is my writing sent somewhere online?

The plugin does not require an online service. Its records are kept in your vault and local plugin settings. Your own backup or synchronization service may still copy those files according to its own settings. Like I mentioned, this plugin just creates history notes that are like any other note in your vault, independent from the internet.

## Useful ways to work

### A simple novel-writing workflow

1. Put chapters in a `Chapters` folder
2. Select that folder in Tracked Changes
3. Exclude archives, templates, or duplicated drafts you do not need to follow
4. Start with the **Balanced** grouping style
5. Open Changes after a revision session to compare the newest entry with earlier wording
6. Use **Flush now** before a major rewrite if you want a clear boundary in the timeline
7. Keep the `Tracked Changes` folder and plugin data in your backups

### A careful line-editing workflow

1. Track the chapter or document you are editing
2. Choose the **Detailed** grouping style
3. Work through one editing pass at a time
4. Use **Inline changes** to compare removed and inserted wording together
5. Use **Before change** when you need to see a deleted passage in its full paragraph
6. Return to **Balanced** later if the timeline becomes too detailed for everyday drafting

### An office-document workflow

1. Track the active report, proposal, or policy folder
2. Exclude templates and superseded copies
3. Use **Balanced** for collaborative preparation or **Streamlined** for long drafting session
4. Flush pending changes before a meeting or review
5. Use timestamps to identify when important wording changed
6. Keep normal backups and follow your organization’s retention rules

### A clean timeline habit

Use **Flush now** at meaningful boundaries, such as:

- Before a structural rewrite
- After finishing a scene or section
- Before moving a large passage to another note
- At the end of a writing session
- Before changing grouping settings

This does not create artificial snapshots of the whole note. It simply finishes the changes that are already pending.

## Quick reference

### Everyday actions

| I want to… | Where to go |
|---|---|
| Track the note I am editing | Command palette → **Track active note** |
| Track several notes or folders | Settings → Tracked Changes → **Notes and folders** |
| Save pending edits immediately | Settings → Tracked Changes → **Pending Changes** |
| Open the current note’s history | Command palette → **Open history for active note** |
| Pick any saved history | History-clock ribbon icon or **Choose a change history to open** |
| See removed and added text together | Changes viewer → **Inline changes** |
| See the note after an edit | Changes viewer → **After change** |
| See the note before an edit | Changes viewer → **Before change** |
| Change highlight colors | Settings → Tracked Changes → **Highlight colors** |
| Move history notes to another folder | Settings → Tracked Changes → **Storage** |
| Stop recording but keep history | **Stop tracking active note** or clear its selection |
| Permanently erase a history | Settings → Tracked Changes → **History logs → Delete** |

### Default settings at a glance

| Setting | Default |
|---|---:|
| Inactivity delay | 10 seconds |
| Maximum group duration | 30 seconds |
| Minimum changed characters | 5 |
| Minimum pasted-text length | 40 characters |
| History folder | `Tracked Changes` |
| Insertion highlight | Green |
| Deletion highlight | Red |
| Cross-note paste highlight | Purple |

### Words used in this guide

| Term | Simple meaning |
|---|---|
| **Source note** | Your original note—the one you write and edit |
| **History note / change log** | The Markdown note containing timestamped change records |
| **Starting copy** | The note’s contents when tracking began |
| **Entry** | One committed group of changes with a timestamp |
| **Pending changes** | Captured edits waiting for the current group to be finished |
| **Flush** | Finish and save pending groups immediately |
| **Reconstruct** | Rebuild the note’s complete text at a chosen entry |
| **Cross-note paste** | Pasted text associated with another currently tracked note |
| **Exclusion** | A note or folder intentionally left out of a broader selection |

> [!tip]
> YAY! Omg you're ready (and I'm finally done typing! Congrats to us BOTH!)
>
> Start with a test note, make a few edits, and explore the Changes viewer to feel out the plugin. Once the workflow feels familiar, select the folders and/or individual notes that you'd like to actually track. Then ideally you'd forget about the plugin completely until you need it! Tracked Changes is just supposed to be something that is non-intrusive and completely out of the way!
> 
# Final Message
Let me know if you encounter any issues, and I'll do my best to fix them. Also let me know if there are some features that you'd like to see! I'll be adding some of my own as things come up during my use, but you may work differently than I do, so reach out! Cheers!
