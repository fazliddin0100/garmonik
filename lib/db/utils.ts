export function quoteIdent(ident: string): string {
  if (typeof ident !== 'string') {
    throw new TypeError('Identifier must be a string');
  }
  return `"${ident.replace(/"/g, '""')}"`;
}
