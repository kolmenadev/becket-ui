---
"@becket-ui/mcp": patch
---

Components: none. `doctor` and `review_usage` echo a value read from the app only when it's well
formed: an installed version only when it's a semver, a Chakra UI dependency only when it's a valid
npm name, and a file path only when it holds plain path characters (letters, digits and
`_ . / @ ( ) [ ] + ~ -`, up to 200). Anything else shows as `<unrecognised value>`, in the text and
the structured result, so text planted in a manifest or a file name can't pose as the server's.
Next.js route paths such as `app/[slug]/page.tsx` and `app/@modal/(.)photo/page.tsx` show as before;
a path with a space in it no longer does.
