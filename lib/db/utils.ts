export function quoteIdent(ident: string): string {
  return '"' + ident.replace(/"/g, '""') + '"';
}
