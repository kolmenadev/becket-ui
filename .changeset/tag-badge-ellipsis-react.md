---
"@becket-ui/react": patch
---

Components: Tag, Badge. Long text truncates at the inline end with an ellipsis, on the left under
`dir="rtl"`, instead of being cut off at both ends. The children sit in an inner `span`; the
accessible name is still the full text.
