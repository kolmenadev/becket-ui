---
"@becket-ui/react": minor
---

Breaking: `Combobox`'s `labels.empty` is a function that gets the typed text, `(query: string) => string`, so a translated message can repeat it. Replace `labels={{ empty: 'Sin resultados' }}` with ``labels={{ empty: (query) => `Sin resultados para «${query}»` }}``. Tests that read the default `No results` now see `No results for “<query>”`.

Components: Combobox. When nothing matches, the message repeats the query, so a typo shows: `No results for “Mexco”`. It's announced once typing pauses for `searchDelay`, not on every key, so a test that reads it from the `status` region has to wait.
