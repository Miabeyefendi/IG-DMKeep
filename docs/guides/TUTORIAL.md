<div align="center">

# 📖 IG-DMKeep Tutorial

**v3.1.0 · Last updated 2026-12-27**

**English** · [Türkçe](../locales/TUTORIAL_TR.md) · [Español](../locales/TUTORIAL_ES.md) · [简体中文](../locales/TUTORIAL_ZH.md) · [Русский](../locales/TUTORIAL_RU.md)

[Back to README](../../README.md) · [Changelog](../../CHANGELOG.md)

</div>

---

This document explains how IG-DMKeep works underneath. If you only want to run
it, the [README](../../README.md) is shorter.

## 📑 Contents

- [Overview](#-overview)
- [Installation](#-installation)
- [Interface tour](#️-interface-tour)
- [Feature reference](#-feature-reference)
- [Configuration reference](#️-configuration-reference)
- [Troubleshooting](#-troubleshooting)
- [FAQ](#-faq)
- [Glossary](#-glossary)

---

## 🔭 Overview

### What it does

Instagram gives you a data download, but what arrives is an archive built for
compliance rather than for reading. IG-DMKeep takes the opposite approach: it
reads the conversation you are looking at, in the browser you are already
logged into, and writes it out in a shape you can actually use.

### How it works

```
  DM thread open in the page
        |
        |  scroll driver walks the thread backwards
        v
  DOM parser  ------------------> message records
        |                          text, timestamp, sender, reactions
        |
  network hooks (fetch / XHR / PerformanceObserver)
        |                          direct media URLs the DOM never shows
        v
  merge by page element
        |
        +--> JSON        structured, for processing
        +--> TXT         plain, for reading
        +--> Markdown    for publishing
        +--> ZIP         text plus the downloaded media files
```

The important part is the second input. Instagram does not put a usable link to
a reel or a voice note in the DOM, so parsing the page alone gives you a message
that says "there was a video here". The hooks watch the traffic the page itself
generates and keep the URLs that go past.

### File layout

| Path | What it is |
|---|---|
| `src/core/instadm-scraper-v2.js` | The current tool, everything described here. This is the file you paste |
| `src/core/v2/`, `src/configs/`, `src/utils/`, `src/services/`, `src/assets/` | The parts of v2. `node build.js` joins them into the file above |
| `src/core/instadm-scraper.js` | The original 342-line version, console output and text export |

---

## 📦 Installation

### Requirements

- A desktop browser. The mobile site does not render the conversation the same
  way and is not supported.
- Your own Instagram account, logged in at `www.instagram.com`.
- Nothing else. No extension, no build step, no API key.

### Step by step

1. Open `www.instagram.com` and log in.
2. Open the DM thread you want to save. **Not the inbox list, the thread
   itself.** The script reads what is rendered, and on the inbox there is no
   conversation to read.
3. Wait until the messages are visible.
4. Open the console with `F12`, or `Ctrl + Shift + J` on Chrome and Edge,
   `Ctrl + Shift + K` on Firefox, `Cmd + Option + J` on a Mac.
5. Paste the whole of `instadm-scraper-v2.js` and press Enter.

Some browsers block pasted code in the console until you type `allow pasting`
once. That is a browser safety feature, not an error from this script.

### Verifying it worked

The overlay panel appears over the page. If instead you see
`Conversation container not found`, step 2 did not happen: go into the thread
and try again. If you are already in it, open Selectors, press Pick next to
Message and click any message.

### Uninstalling

Press Close in the panel or reload the page. Nothing is installed. If you taught
the script any selectors, they stay in the browser's `localStorage` under
`ig-dmkeep-selectors`; to remove them, press Clear next to each one in the
Selectors screen.

---

## 🖥️ Interface tour

The panel is injected into the page and floats above it. The layout underneath
is untouched, so Instagram keeps working while the panel is open. A menu on the
left opens four screens, and moves to the bottom in a narrow window. The status
line and the scan button are at the top of all of them. The panel follows the
light or dark theme of your computer.

| Area | What it holds |
|---|---|
| Chat | Counts, search, type filter and the collected messages, each with a checkbox |
| Selectors | What the script found for messages, senders, dates, photos and voice messages, with Pick buttons to correct it |
| Export | Download buttons, audio to text, link and media options |
| Settings | Language, version, links |

During a scan the panel shrinks to the corner. The status, the progress and the
Stop button stay visible.

---

## 🧩 Feature reference

### Teaching selectors

**What it does.** When the script cannot find the messages, or mixes them up,
you show it which part of the page is what.

**How it works.** In the Selectors screen, press Pick on a row and click that
part in the chat. The script works out a selector, frames everything on the page
that matches and writes how many it found. If one is left without a frame, click
it too, or press Try another match. After Use this, the selector is kept in that
browser and comes before the automatic search. Esc cancels. Copy settings gives
you what you taught as JSON, and someone with the same layout can load it with
Paste settings.

**Limits.** You can only click what is on screen. If Instagram changes the
layout, a taught selector stops matching, its row shows 0, and you have to pick
again.

### Media capture and the hook system

**What it does.** Recovers direct URLs for reels, voice messages and
full-resolution images.

**How it works.** Before scanning starts, `fetch` and `XMLHttpRequest` are
wrapped so every request the page makes passes through the tool first. In
parallel a `PerformanceObserver` watches resource timing entries, which catches
media the page loads through paths the wrappers do not see. Blob URLs are
intercepted as well, because Instagram serves some media as blobs that would
otherwise be unreachable once the page moves on. Whatever looks like media is
kept in a table keyed by message.

**Limits.** A hook only sees traffic that happens while the tool is running.
Media that loaded before you pasted the script has already been and gone, which
is one reason the scan walks the thread rather than reading what is on screen.

### Sender detection

**What it does.** Decides, for each message, whether you sent it or the other
person did.

**How it works.** Instagram puts the author's username in the labels of the
buttons next to each message. The script reads it from there in any page
language, or from the profile link, and works out which name is yours from the
side the messages are on. Without a label it goes by the layout alone.

**Limits.** Group chats show the name, one to one chats show Received and Sent.
A message with no label and no profile link gets no name; in that case teach the
script Sender in the Selectors screen.

### Voice message transcription

**What it does.** Turns voice notes into searchable text in the export.

**How it works.** It does not run speech recognition. Instagram already
generates transcripts for voice messages; this mode requests and collects them,
then attaches each one to its message.

**Limits.** If Instagram has no transcript for a note, there is nothing to
collect. Accuracy is Instagram's, not this tool's.

### ZIP export

**What it does.** Packages the conversation text together with the actual media
files into one archive.

**How it works.** The archive is built in the browser. Each captured media URL
is fetched, held in memory, and written into a structured ZIP alongside the
text export.

**Limits.** This is the slow path, because it downloads every file. Long threads
with many reels take a while and use real bandwidth. Very large conversations
can run into browser memory limits; export in sections if that happens.

---

## ⚙️ Configuration reference

| Group | Option | What it does |
|---|---|---|
| Chat | Search | Shows only messages containing a word or link |
| Chat | Type | Everything, messages, images, audio or reels |
| Chat | Checkboxes | Tick messages to export only those. With none ticked, the whole conversation is exported |
| Selectors | Pick | Teaches the script a message, sender, date, photo, voice message or the message list by clicking it |
| Selectors | Copy settings, Paste settings | Moves what you taught to another browser or person as JSON |
| Export | Download JSON, TXT, MD, ZIP | Saves the file. ZIP also packs the media files |
| Export | Audio to Text | Collects Instagram's transcripts for voice messages |
| Export | Options | Which links go into the export, and whether media files are downloaded into the ZIP |
| Settings | Language | English, Turkish or Spanish, for the panel and the headers in the export |

### Where anything is stored

Your messages, nowhere. Nothing is written outside the export file your browser
saves, and reloading the page discards what was collected. The only thing that
stays is the selectors, if you taught any: `ig-dmkeep-selectors` in
`localStorage`. It holds no messages and no names, only CSS selectors.

---

## 🔧 Troubleshooting

### "Conversation container not found. Open a DM thread first."

**Cause.** The script found no rendered conversation. Being logged in, or
sitting on the inbox list, is not enough.
**Fix.** Click into the thread, wait until messages are visible, then paste. If
the thread is open and the error persists, press Pick next to Message in the
Selectors screen and click any message. If that does not help either, open an
issue with your browser and version.

### Old messages are missing from the export

**Cause.** Instagram unloads messages from the page as you scroll, so they are
not in the DOM to be read.
**Fix.** Let the scan run to completion. It walks the thread backwards on
purpose. Long conversations take time. When the status line says the beginning
or the end may be missing, press Rescan.

### Messages are missing or mixed up, or the sender is wrong

**Cause.** Instagram gives your account a layout the script does not know.
**Fix.** In the Selectors screen, press Pick on the row that is wrong, click that
part in the chat, then press Rescan.

### Media is missing, or the ZIP has fewer files than expected

**Cause.** The media loaded before the hooks were installed, or its URL expired
before the download ran.
**Fix.** Reload the page, paste the script first, and only then scan. Do not
browse the thread manually before starting.

### The browser refuses to accept the pasted script

**Cause.** A browser safety feature against paste-based social engineering.
**Fix.** Type `allow pasting` in the console once, then paste.

### The tab freezes or runs out of memory

**Cause.** A very long thread with a lot of media held in memory for the ZIP.
**Fix.** Export as TXT or JSON instead, or export in sections using the message
selection.

### Collecting a log for a bug report

Copy the console output. **Before posting it, remove anything that identifies
you or the other person:** usernames, message text, session cookies and any
URL containing a token. An issue is public and permanent.

---

## ❓ FAQ

**Does anything leave my machine?**
Only the requests Instagram would make anyway. There is no server belonging to
this project, and no analytics.

**Can it read conversations I am not part of?**
No. It can only see what your own logged-in session can already display.

**Why is there still a v1 file?**
Because 342 lines can be read in one sitting and verified by eye. Some people
would rather audit a small script than trust a large one.

**Does it work on the mobile site?**
No. The conversation is rendered differently there and it has not been tested.

---

## 📕 Glossary

| Term | Meaning |
|---|---|
| Hook | A wrapper around `fetch` or `XHR` that lets the tool see requests the page makes |
| PerformanceObserver | A browser API reporting loaded resources, used to catch media the hooks miss |
| Blob URL | A temporary in-memory URL, used by Instagram for some media |
| Virtual scrolling | Removing off-screen items from the page to save memory, which is why the scan walks the thread |
| Direction | Whether a message was sent by you or received |

---

<div align="center">
<img src="../../assets/divider.svg" width="100%" height="3" alt="">
<br/>
<sub>Built by <b><a href="https://github.com/Miabeyefendi">Miabeyefendi</a></b> · <a href="../../README.md">Back to README</a></sub>
</div>
