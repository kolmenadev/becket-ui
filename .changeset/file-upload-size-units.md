---
"@becket-ui/react": patch
---

Components: FileUpload. The default size text is built from plain arithmetic and unit symbols, so it
reads "4 B", "1.5 kB", "5 MB" or "2.5 GB" whatever the browser's locale, and a server render matches
the client. Pass `labels.size` to localize it.
