// Splits on whitespace and drops repeats so an id the consumer already listed isn't added twice.
export function mergeIDs(...ids: (string | undefined)[]): string | undefined {
  return [...new Set(ids.flatMap((id) => id?.split(/\s+/) ?? []).filter(Boolean))].join(' ') || undefined;
}
