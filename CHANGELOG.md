# Changelog

All notable changes to this project are documented in this file.

## [1.6.0] - 2026-12-03

- Added a terminal command. `npx dsa-problem-downloader <problem-link> --lang python3` saves a problem from its link without a browser, and `npm install -g dsa-problem-downloader` installs it as `dsa-dl`. It runs the extension's own `content.js`, so both always support the same sites. See "Terminal Command" in the README.
- Fixed Educative starter code downloads failing with "Could not find code editor on this Educative page" when Educative refuses the per-language code request, for example when not logged in. The extension now falls back to Educative's public problem endpoint.

## [1.5.1] - 2026-10-05

- Fixed Educative problem descriptions coming out empty or incomplete. The statement is now read from every text block between the "Statement" and "Examples" headings (HTML and Markdown), instead of only the first HTML block, which on some problems is the "Try it yourself" section.
- Fixed KaTeX math in Educative descriptions. Formulas are converted from their TeX source (e.g., `1 ≤ n ≤ 10^(3)`) instead of appearing duplicated, and `\neq`, `\le`, braced exponents like `2^{31}`, and subscripts now render correctly.
- Fixed Educative hover definitions and glossary terms running into the surrounding text. Definitions now appear in parentheses after the term.
- Fixed C++ and C# Educative downloads being saved with a `.txt` extension.
- The popup now shows "Educative" as the provider name and lists Educative among supported sites.
- Reduced the extension package from about 230 KB to 32 KB by leaving an unused icon file out of the build.

## [1.5.0] - 2026-09-18

- Added Educative.io problem support for `www.educative.io/interview-prep/coding/...` pages.
- Parses KaTeX math constraints within problem descriptions for better readability in plain text.
- Added extraction of dynamic SSR HTML state to parse available languages, circumventing the need for an additional API round-trip.
- Automatically queries Educative REST API to fetch starter code specific to user's selected language.

## [1.4.0] - 2026-08-11

- Added InterviewBit problem support for `www.interviewbit.com/problems/...` pages.
- Added CSP-safe `inject.js` for extracting Monaco editor content and page data via `postMessage`, avoiding Manifest V3 inline script restrictions.
- Added internal API integration (`/v2/problems/.../codes/`) to fetch starter code for any language without manually switching the InterviewBit editor dropdown.
- Added `web_accessible_resources` entry for `inject.js` on InterviewBit domains.
- Updated extension metadata, privacy policy, and Chrome Web Store notes for the new provider and API usage.

## [1.3.1] - 2026-07-24

- Fixed superscript/subscript rendering in downloaded problem descriptions. HTML `<sup>` and `<sub>` tags (e.g., `2<sup>31</sup>`) are now converted to readable `^(...)` and `_(...)` notation instead of being silently dropped.

## [1.3.0] - 2026-06-18

- Added Code360 problem support for `www.naukri.com/code360/problems/...` pages.
- Added Code360 language discovery and starter-code downloads through Code360's first-party public problem APIs.
- Normalized Python download indentation to 4-space leading indentation to avoid mixed tab/space issues in `.py` files.
- Updated extension metadata, privacy copy, and Chrome Web Store notes for the new provider and first-party API usage.

## [1.2.0] - 2026-05-30

- Added GeeksforGeeks problem support.
- Improved language detection for supported problem pages.

## [1.0.0]

- Initial release with LeetCode support.