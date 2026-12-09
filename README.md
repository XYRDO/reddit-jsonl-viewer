# Reddit JSONL Reader & Viewer

A standalone, 100% free, zero-dependency, fully customizable client-side reader and viewer for Reddit `.jsonl`, `.ndjson`, and `.json` data exports. Everything runs locally in your browser—no data is uploaded to any external server.

---

## Key Features

- **Threaded Comment Hierarchy ("Comments with Respect to Post")**:
  - Automatically reconstructs hierarchical, recursive comment trees under each post.
  - Color-coded vertical indent guidelines for all nesting depths (supports 25+ levels).
  - 1-click collapse/expand for any comment subtree.
  - **OP** badges for original poster comments.
  - **Jump to Parent** (`↑ Parent`) button with smooth scroll and visual highlight.
  - Automatically synthesizes parent post cards from `link_title` and `link_permalink` when the original post object is not included in the file.
- **Hyperlinking**:
  - Clickable subreddit links (`r/...`) and user profile links (`u/...`).
  - Direct Reddit thread permalinks (`↗ View on Reddit`).
  - Markdown links and bare web URLs auto-hyperlinked with `rel="noopener noreferrer"`.
- **Rich Media & Markdown**:
  - Parses bold, italics, strikethrough, blockquotes, code blocks, and lists.
  - Reddit Spoilers (`>!spoiler!<`) with click/hover reveal.
  - Embedded image attachments (`i.redd.it`, `preview.redd.it`, image galleries) and GIPHY animations.
  - Built-in full-screen Image Lightbox.
- **Full Customizations**:
  - **6 Themes**: Reddit Dark, Clean Light, OLED True Black, Forest Nord, Cyber Neon, Sunset Warm.
  - **6 Accent Colors**: Reddit Orange (`#ff4500`), Sky Blue, Emerald Green, Royal Purple, Rose Red, Amber Gold.
  - **3 Density Modes**: Compact, Balanced, Spacious.
  - **4 Typography Choices**: Modern Sans, Native System UI, Editorial Serif, Technical Monospace.
  - Preferences are saved automatically in browser `localStorage`.
- **Filtering, Search, Pagination & Analytics**:
  - Instant full-text search with inline match highlighting across titles, comments, authors, and subreddits.
  - Subreddit dropdown + clickable chip cloud, author dropdown, flair filter, minimum score slider, and media/OP toggles.
  - **4 Default Reader Views**: Threaded, Posts Only, Comments Only, and Analytics Dashboard (with pagination for large datasets).
  - **Rich Archive Schema Support**: Renders image galleries (`gallery_data`), embedded crossposts (`crosspost_parent_list`), polls (`poll_data`), videos (`reddit_video`), and `_meta` archival badges (`is_edited`, `was_deleted_later`, `was_initially_deleted`, `removal_type`).
  - 1-click export of filtered results to **JSON** or **CSV**.
- **✨ Arctic Studio (Separate Dedicated Menu)**:
  - Keeps the default front page completely clean while providing an optional dedicated Studio tab (`✨ Arctic Studio`) for Project Arctic Shift workflows:
    - **Archive Search**: Query `/api/posts/search` and `/api/comments/search` with structured filters (`subreddit`, `author`, `after`, `before`, `limit`, `sort`, `over_18`, `link_id`).
    - **Comment Tree & Batch ID Lookup**: Fetch nested comment trees (`/api/comments/tree`), batch post/comment IDs (`/api/posts/ids`, `/api/comments/ids`), and short-link resolutions (`/api/short_links`).
    - **Subreddits & Users Explorer**: Query subreddit search, rules, wikis, user stats, user-to-user/user-to-subreddit interactions, and aggregate flairs.
    - **Time Series & Aggregations**: Visualize `/api/time_series` and `/api/*/search/aggregate` trends.
    - **Large Dump Streamer**: Line-by-line streaming importer (`File.stream()`) with pre-import filtering for large `.jsonl`/`.ndjson` dumps without overloading browser memory.

---

## How to Use

### Option 1: Direct File Open (Offline & Zero-Install)
Keep `index.html`, `app.js`, `studio.js`, `style.css`, and `server.js` together in one folder, then open `index.html` directly in Google Chrome, Microsoft Edge, Mozilla Firefox, or Safari and drag and drop your `.jsonl`, `.ndjson`, or `.json` files into the dropzone.

### Option 2: Local HTTP Server
Run with Node.js:
```bash
node server.js
```
Then open `http://localhost:8085/` in your browser.

### Option 3: Standalone Windows Desktop App & Installer (`.exe`)
Download and run [`dist/RedditJsonlViewer-Setup.exe`](dist/RedditJsonlViewer-Setup.exe) (or portable [`dist/RedditJsonlViewer.exe`](dist/RedditJsonlViewer.exe)):
- Installs per-user with no admin privileges required (`%LocalAppData%\RedditJsonlViewer`).
- Includes Desktop & Start Menu shortcuts, an uninstaller (`--uninstall` or Windows Settings → Apps), and embeds all web assets directly inside the executable.
- To rebuild from source on Windows:
```powershell
powershell -ExecutionPolicy Bypass -File installer\build.ps1
```

---

## Credits & Attribution

- **Project Arctic Shift (`ArthurHeitmann/arctic_shift`)**: The optional **✨ Arctic Studio** menu, API query builders, and extended dump schema rendering (`_meta` fields, `2023-04+` / `2023-11+` / `2026-10` archive structures, and `.zst` streaming workflow references) are built around the open-source specification, schemas, and community API created by **[ArthurHeitmann](https://github.com/ArthurHeitmann)**:
  - GitHub Repository: [github.com/ArthurHeitmann/arctic_shift](https://github.com/ArthurHeitmann/arctic_shift)
  - API & Web Interface: [arctic-shift.photon-reddit.com](https://arctic-shift.photon-reddit.com/)
- This viewer is an independent client-side application and is **not** officially affiliated with or endorsed by ArthurHeitmann or Reddit Inc.

---

## Disclaimer, Intended Use & Legal Notice

### Intended Use & API Etiquette
- This software is intended solely as a **local, offline utility and lightweight research/moderation viewer** for reading, organizing, archiving, and visualizing Reddit data exports (`.jsonl`, `.ndjson`, `.json`) that you own, have exported from your own account, or have lawfully obtained from publicly available archives.
- **Respect Community Infrastructure**: The Arctic Shift API is a free, rate-limited community service with **no uptime, completeness, or performance guarantees**. Do not use this tool for automated bulk scraping, high-frequency polling, or flooding API endpoints; respect `429` rate-limit reset headers and use compressed archive dumps for large-scale offline processing.

### Legal Compliance & Prohibited Conduct
- **No Unlawful or Criminal Use**: This tool must **not** be used for any unlawful purpose or criminal offence, including but not limited to:
  - Unauthorized scraping, harvesting, or circumvention of access controls.
  - Harassment, stalking, cyberbullying, intimidation, or doxxing of individuals.
  - Defamation, identity theft, fraud, or violation of data protection and privacy laws (such as GDPR, CCPA, or local equivalents).
- **Data Removal Requests**: If you wish to check if your Reddit data appears in public archives or request removal, please use the official removal forms referenced by Project Arctic Shift:
  - [Arctic Shift Removal & Support Form](https://docs.google.com/forms/d/e/1FAIpQLSfzkmE8Bg6K_xii7aRm66ljzvo2tR59lTsdJ99acW4WX786Vw/viewform?usp=sf_link) | [Pushshift](https://docs.google.com/forms/d/1JSYY0HbudmYYjnZaAMgf2y_GDFgHzZTolK6Yqaz6_kQ) | [PullPush](https://removals.pullpush.io/) | [Archive.org](https://help.archive.org/help/how-do-i-request-to-remove-something-from-archive-org)
- **User Responsibility**: You are solely responsible for how you obtain, store, process, and use any dataset loaded into this viewer, as well as for complying with all applicable local, state, national, and international laws and Reddit's Terms of Service.

### No Warranty & Limitation of Liability
This software is provided **"AS IS"**, without warranty of any kind, express or implied, including but not limited to the warranties of merchantability, fitness for a particular purpose, and non-infringement. In no event shall the authors or contributors be liable for any claim, damages, or other liability arising from the use or misuse of this software.
