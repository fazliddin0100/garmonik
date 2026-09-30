export function quoteIdent(name: string): string {
  const safe = name.replace(/"/g, '""');
  return `"${safe}"`;
}
