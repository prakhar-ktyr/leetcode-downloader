# Privacy Policy for DSA Problem Downloader

**Last updated:** 2026-09-18

## What Data We Collect

DSA Problem Downloader does **not** collect, store, or transmit any personal data or browsing information.

## How the Extension Works

When you click the extension icon on a supported problem page (LeetCode, GeeksforGeeks, Code360, InterviewBit, or Educative), the extension reads the problem title, description, and starter code from the page's existing structured data or first-party problem APIs used by that platform. This data is used solely to generate a downloadable file on your device.

For LeetCode, Code360, InterviewBit, and Educative, the extension issues first-party requests to the platform's own problem-data endpoints to retrieve the structured description and starter code for the currently open problem. For InterviewBit specifically, the extension calls the platform's `/v2/problems/.../codes/` endpoint to fetch starter code for the user's selected language. For Educative, it hits `/api/collection/...` or `/api/interview-prep/...`. These requests are limited to the problem you explicitly open and do not send your downloaded files to the developer or any third-party service.

## Third-Party Services

This extension does not use any third-party analytics, cookies, or tracking mechanisms. It only communicates with the first-party problem endpoints required to retrieve the current problem data from supported sites.

## Data Storage

The extension does not use `chrome.storage`, local storage, or any other persistence mechanism. Each interaction is independent — no history of downloaded problems is kept.

## Data Sharing

No data is shared with any third party. Ever.

## Changes to This Policy

If this privacy policy changes, updates will be posted to this page. The "Last updated" date at the top will be revised accordingly.

## Contact

If you have questions about this privacy policy, please open an issue at:
https://github.com/prakhar-ktyr/leetcode-downloader/issues
