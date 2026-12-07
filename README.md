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
- **Filtering, Search & Analytics**:
  - Instant full-text search across titles, comments, authors, and subreddits.
  - Subreddit dropdown + clickable chip cloud, flair filter, minimum score slider, and media/OP toggles.
  - **4 Views**: Threaded, Posts Only, Comments Only, and Analytics Dashboard.
  - 1-click export of filtered results to **JSON** or **CSV**.

---

## How to Use

### Option 1: Direct File Open (Offline & Zero-Install)
Open `index.html` and other ("app.js server.js and style.css" in one folder including index.html) directly in Google Chrome, Microsoft Edge, Mozilla Firefox, or Safari, then drag and drop your `.jsonl`, `.ndjson`, or `.json` files into the sidebar dropzone.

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

## Disclaimer, Intended Use & Legal Notice

### Intended Use
This software is intended solely as a **local, offline utility** for reading, organizing, archiving, and visualizing Reddit data exports (`.jsonl`, `.ndjson`, `.json`) that you own, have exported from your own account, or have lawfully obtained from publicly available archives for legitimate personal, educational, or research purposes.

### Legal Compliance & Prohibited Conduct
- **No Unlawful or Criminal Use**: This tool must **not** be used for any unlawful purpose or criminal offence, including but not limited to:
  - Unauthorized scraping, harvesting, or circumvention of access controls.
  - Harassment, stalking, cyberbullying, intimidation, or doxxing of individuals.
  - Defamation, identity theft, fraud, or violation of data protection and privacy laws (such as GDPR, CCPA, or local equivalents).
- **User Responsibility**: You are solely responsible for how you obtain, store, process, and use any dataset loaded into this viewer, as well as for complying with all applicable local, state, national, and international laws and Reddit's Terms of Service.

### No Warranty & Limitation of Liability
This software is provided **"AS IS"**, without warranty of any kind, express or implied, including but not limited to the warranties of merchantability, fitness for a particular purpose, and non-infringement. In no event shall the authors or contributors be liable for any claim, damages, or other liability arising from the use or misuse of this software.
