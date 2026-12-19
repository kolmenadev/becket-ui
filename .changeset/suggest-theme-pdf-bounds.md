---
"@becket-ui/mcp": patch
---

Components: none. `suggest_theme` reads a crafted PDF in linear time. A font name is cut to
PostScript's 127-character limit before it's cleaned up, and the colors a manual states are
deduplicated with a set and capped at the first 50. A PDF of 80,000 distinct hex codes took over
15 s and now takes about half a second; real manuals read as before.
