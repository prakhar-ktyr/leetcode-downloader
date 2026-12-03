#!/usr/bin/env node
// dsa-dl: save a coding problem as a starter file, from the terminal.
//
// This runs the extension's own content.js inside jsdom (a browser DOM for Node), so the
// extension and this command share one copy of the code for each site. Only the parts that
// need a real browser are replaced here: network requests, saving the file, and the
// InterviewBit page script (inject.js).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { JSDOM, VirtualConsole } from 'jsdom';

const PACKAGE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(fs.readFileSync(path.join(PACKAGE_DIR, 'package.json'), 'utf8'));

const USER_AGENT = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const REQUEST_TIMEOUT_MS = 30_000;
const EMPTY_PAGE = '<!doctype html><html><head></head><body></body></html>';

// Hostname without "www." -> site name, and whether the problem data is in the page HTML.
// LeetCode and Code360 are read entirely from their APIs, so their pages are never loaded.
const SITES = {
    'leetcode.com': { name: 'LeetCode', needsPageHtml: false },
    'geeksforgeeks.org': { name: 'GeeksforGeeks', needsPageHtml: true },
    'practice.geeksforgeeks.org': { name: 'GeeksforGeeks', needsPageHtml: true },
    'naukri.com': { name: 'Code360', needsPageHtml: false },
    'interviewbit.com': { name: 'InterviewBit', needsPageHtml: true },
    'educative.io': { name: 'Educative', needsPageHtml: true }
};

// What people type -> the language ids the sites use, most preferred first.
// Newest versions come first (Code360 offers Python 3.10 and 3.5, for example), and
// "python" and "py" mean Python 3, because LeetCode's "python" is Python 2.
const PYTHON = ['python3', 'py3_10', 'py3', 'python'];
const CSHARP = ['csharp', 'c#'];
const CPP = ['cpp_11', 'cpp', 'c++'];
const GO = ['golang', 'go'];
const LANGUAGE_ALIASES = {
    python: PYTHON,
    python3: PYTHON,
    py: PYTHON,
    py3: PYTHON,
    cpp: CPP,
    'c++': CPP,
    java: ['java_17', 'java'],
    js: ['javascript'],
    ts: ['typescript'],
    cs: CSHARP,
    csharp: CSHARP,
    'c#': CSHARP,
    go: GO,
    golang: GO
};

const HELP = `Usage: dsa-dl <problem-link> [options]

Saves a coding problem as a starter file: the problem description in a comment,
followed by the starter code.

Options:
  -l, --lang <language>  Language to save, e.g. python3, java, cpp, js
                         (default: the site's default language)
  -o, --out <folder>     Folder to save the file in (default: current folder)
      --list             List the languages this problem offers
  -f, --force            Replace the file if it already exists
  -h, --help             Show this help
  -v, --version          Show the version number

Examples:
  dsa-dl https://leetcode.com/problems/two-sum/ --lang python3
  dsa-dl https://leetcode.com/problems/two-sum/ --list

Supported links:
  https://leetcode.com/problems/<problem>/
  https://www.geeksforgeeks.org/problems/<problem>/1
  https://www.naukri.com/code360/problems/<problem>
  https://www.interviewbit.com/problems/<problem>/
  https://www.educative.io/interview-prep/coding/<problem>

Premium or login-only problems: set DSA_COOKIE to the cookies of a logged-in
browser tab on that site. They are only sent to that site.
  DSA_COOKIE='LEETCODE_SESSION=...; csrftoken=...' dsa-dl <problem-link>
`;

function normalize(value) {
    return String(value ?? '').toLowerCase().replace(/[^a-z0-9#+]/g, '');
}

function findLanguage(languages, requested) {
    const wanted = normalize(requested);
    const idsOf = (language) => [language.value, language.langType, language.label].filter(Boolean).map(normalize);

    for (const id of LANGUAGE_ALIASES[wanted] || [wanted]) {
        const match = languages.find((language) => idsOf(language).includes(normalize(id)));
        if (match) {
            return match;
        }
    }

    // Last tries: a file extension ("rb") or the start of a label ("java 17")
    return languages.find((language) => language.fileExtension === wanted)
        || languages.find((language) => normalize(language.label).startsWith(wanted))
        || null;
}

function formatLanguages(languages) {
    const width = Math.max(...languages.map((language) => language.value.length));
    return languages
        .map((language) => `  ${language.value.padEnd(width)}  ${language.label} (.${language.fileExtension})`)
        .join('\n');
}

function parseProblemLink(input) {
    let url;
    try {
        url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
    } catch {
        return null;
    }

    url.protocol = 'https:';
    const site = SITES[url.hostname.replace(/^www\./, '')];
    return site ? { url, site } : null;
}

// Requests mirror what the browser sends: cookies only go to the problem's own site,
// and other sites get just the origin as Referer.
function createFetch(problemUrl, cookie) {
    return (input, init = {}) => {
        const target = new URL(String(input), problemUrl);
        const sameOrigin = target.origin === problemUrl.origin;

        return fetch(target, {
            ...init,
            signal: init.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            headers: {
                'User-Agent': USER_AGENT,
                Referer: sameOrigin ? problemUrl.href : `${problemUrl.origin}/`,
                ...(sameOrigin && cookie ? { Cookie: cookie } : {}),
                ...init.headers
            }
        });
    };
}

// InterviewBit keeps the problem in `__INTERVIEWBIT__.problemsData = {...}` inside a page
// script. Returns that JSON text, or null.
function readInterviewBitProblemsData(html) {
    const match = /problemsData\s*=\s*([{"])/.exec(html);
    if (!match) {
        return null;
    }

    const start = match.index + match[0].length - 1;
    let depth = 0;
    let inString = false;

    try {
        for (let i = start; i < html.length; i += 1) {
            const char = html[i];

            if (inString) {
                if (char === '\\') {
                    i += 1;
                } else if (char === '"') {
                    inString = false;
                    if (depth === 0) {
                        return JSON.parse(html.slice(start, i + 1)); // the value was a JSON string
                    }
                }
            } else if (char === '"') {
                inString = true;
            } else if (char === '{') {
                depth += 1;
            } else if (char === '}') {
                depth -= 1;
                if (depth === 0) {
                    return html.slice(start, i + 1);
                }
            }
        }
    } catch {
        // Malformed data: reported as "not found" below
    }

    return null;
}

async function openProblemPage({ url, site }, siteFetch) {
    let html = EMPTY_PAGE;

    if (site.needsPageHtml) {
        const response = await siteFetch(url.href);
        if (!response.ok) {
            throw new Error(`Could not open the problem page: HTTP ${response.status}.`);
        }
        html = await response.text();
    }

    const virtualConsole = new VirtualConsole();
    virtualConsole.sendTo(console, { omitJSDOMErrors: true });
    const { window } = new JSDOM(html, { url: url.href, runScripts: 'outside-only', virtualConsole });

    // Network requests go through Node, with relative URLs resolved against the problem page.
    window.fetch = siteFetch;

    // The extension saves through a temporary link; here the caller writes the file instead.
    window.URL.createObjectURL = () => 'blob:dsa-dl';
    window.URL.revokeObjectURL = () => {};
    window.HTMLAnchorElement.prototype.click = () => {};

    // InterviewBit: the extension injects inject.js to read the page's own problemsData.
    // Page scripts don't run here, so answer that request from the HTML instead.
    window.chrome = { runtime: { getURL: (file) => `chrome-extension://dsa-dl/${file}` } };
    new window.MutationObserver((mutations) => {
        const injected = mutations.some(({ addedNodes }) => [...addedNodes]
            .some((node) => node.tagName === 'SCRIPT' && node.src.endsWith('/inject.js')));
        if (!injected) {
            return;
        }

        const problemsData = readInterviewBitProblemsData(html);
        window.dispatchEvent(new window.MessageEvent('message', {
            source: window,
            data: problemsData
                ? { type: 'DSA_DOWNLOADER_EXTRACT_SUCCESS', data: { problemsData } }
                : { type: 'DSA_DOWNLOADER_EXTRACT_ERROR', error: 'Could not find the problem data on this InterviewBit page.' }
        }));
    }).observe(window.document, { childList: true, subtree: true });

    window.eval(fs.readFileSync(path.join(PACKAGE_DIR, 'content.js'), 'utf8'));
    return window;
}

async function main(argv) {
    let parsed;
    try {
        parsed = parseArgs({
            args: argv,
            allowPositionals: true,
            options: {
                lang: { type: 'string', short: 'l' },
                out: { type: 'string', short: 'o' },
                list: { type: 'boolean' },
                force: { type: 'boolean', short: 'f' },
                help: { type: 'boolean', short: 'h' },
                version: { type: 'boolean', short: 'v' }
            }
        });
    } catch (error) {
        console.error(`dsa-dl: ${error.message}\nRun "dsa-dl --help" for usage.`);
        return 2;
    }

    const { values, positionals } = parsed;

    if (values.help) {
        process.stdout.write(HELP);
        return 0;
    }

    if (values.version) {
        console.log(version);
        return 0;
    }

    if (positionals.length !== 1) {
        console.error(positionals.length ? 'dsa-dl: pass one problem link at a time.' : HELP);
        return 2;
    }

    const link = parseProblemLink(positionals[0]);
    if (!link) {
        console.error(`dsa-dl: "${positionals[0]}" is not a supported problem link.\nRun "dsa-dl --help" to see the supported links.`);
        return 2;
    }

    const cookie = process.env.DSA_COOKIE?.trim() || '';
    const window = await openProblemPage(link, createFetch(link.url, cookie));

    try {
        const downloader = window.__dsaProblemDownloader;
        const problem = await downloader.getProblemInfo();

        if (!problem.languages.length) {
            throw new Error('This problem has no starter code to download. If it is a premium or login-only problem, set DSA_COOKIE (see "dsa-dl --help").');
        }

        if (values.list) {
            console.log(`${problem.title} (${link.site.name}). Pass one of these to --lang:\n${formatLanguages(problem.languages)}`);
            return 0;
        }

        const language = values.lang
            ? findLanguage(problem.languages, values.lang)
            : problem.languages.find((item) => item.value === problem.selectedLanguage) || problem.languages[0];

        if (!language) {
            console.error(`dsa-dl: ${problem.title} is not available in "${values.lang}". Available languages:\n${formatLanguages(problem.languages)}`);
            return 1;
        }

        const download = await downloader.downloadProblem(language.value);
        const outDir = values.out || '.';
        const outPath = path.join(outDir, download.filename);

        if (fs.existsSync(outPath) && !values.force) {
            console.error(`dsa-dl: ${outPath} already exists. Use --force to replace it.`);
            return 1;
        }

        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(outPath, download.content);
        console.log(`Saved ${outPath} (${problem.title}, ${language.label})`);
        return 0;
    } finally {
        window.close(); // stops the extension's leftover timers so the process can exit
    }
}

main(process.argv.slice(2)).then(
    (exitCode) => {
        process.exitCode = exitCode;
    },
    (error) => {
        if (error?.message === 'fetch failed') {
            const reason = error.cause?.code ? ` (${error.cause.code})` : '';
            console.error(`dsa-dl: could not reach the site${reason}. Check your internet connection.`);
        } else if (error?.name === 'TimeoutError') {
            console.error('dsa-dl: the site took too long to respond. Try again in a moment.');
        } else if (error?.message === 'Unsupported problem page') {
            console.error('dsa-dl: that link is not a problem page. Run "dsa-dl --help" to see the supported links.');
        } else {
            console.error(`dsa-dl: ${error?.message || error}`);
        }
        process.exitCode = 1;
    }
);
