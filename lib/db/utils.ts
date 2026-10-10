export function quoteIdent(name: string): string {
  // Prevent SQL injection by escaping quotes within identifiers and wrapping in double quotes
  return `"${name.replace(/"/g, '""')}"`;
}
