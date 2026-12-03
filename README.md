# DSA Problem Downloader

A lightweight Chrome/Firefox extension that opens a language selector for LeetCode, GeeksforGeeks, Code360, InterviewBit, and Educative problems, then downloads the exact starter file you choose. It also works as a terminal command: see [Terminal Command](#terminal-command).

Instead of brittle scraping, the extension reads each site's structured problem payload to reliably pull the problem title, description, constraints, and starter code for the language you select in the popup.

This tool automates the extraction process—perfect for compiling offline Data Structures and Algorithms study notes, practicing locally in your IDE, or staging algorithm content for educational platforms like AlgoJourney.

## Features
* **Multi-Platform Support:** Open supported problem pages on LeetCode, GeeksforGeeks, Code360, InterviewBit, or Educative and download them from the same extension popup.
* **Exact Language Selector:** Choose from the exact languages exposed by the current problem before downloading, so stale page state does not force the wrong file type.
* **Smart Defaulting:** Preselects the detected page language when available, but always lets you override it manually.
* **Structured Data Extraction:** Uses LeetCode's GraphQL data, GeeksforGeeks' embedded page state, Code360's public problem APIs, InterviewBit's page state, and Educative's REST APIs instead of relying on brittle selectors.
* **Smart Commenting:** Wraps the HTML-stripped problem description in the correct comment syntax for your chosen language.

## How It Works
1. Open a supported LeetCode, GeeksforGeeks, Code360, InterviewBit, or Educative problem page.
2. Click the extension icon to open the popup.
3. Pick the language you want from the selector.
4. Click **Download Starter File**.

## Terminal Command

The same downloader also runs in a terminal, with no browser. It needs Node.js 18.3 or newer.

```bash
npx dsa-problem-downloader https://leetcode.com/problems/two-sum/ --lang python3
```

This saves `two-sum.py` in the current folder. To use it often, install the short `dsa-dl` command once:

```bash
npm install -g dsa-problem-downloader
dsa-dl https://leetcode.com/problems/two-sum/ --lang python3
```

| Option | What it does |
| --- | --- |
| `-l, --lang <language>` | Language to save: `python3`, `java`, `cpp`, `js`, and so on. Without it, the site's default language is used. |
| `-o, --out <folder>` | Folder to save the file in. Default: the current folder. |
| `--list` | List the languages the problem offers. |
| `-f, --force` | Replace the file if it already exists. Without it, existing files are never overwritten. |

**Premium or login-only problems:** copy the cookies from a logged-in browser tab (DevTools → Network → any request to the site → Request Headers → `cookie`) and pass them in `DSA_COOKIE`. They are only sent to the site the problem is on.

```bash
DSA_COOKIE='LEETCODE_SESSION=...; csrftoken=...' dsa-dl https://leetcode.com/problems/<premium-problem>/
```

To run it from a clone of this repository: `npm install`, then `node cli/dsa-dl.mjs <problem-link>`.

## How to Install Locally
1. Clone this repository.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the cloned directory.