export function quoteIdent(name: string): string {
  if (typeof name !== 'string') {
    throw new Error('Identifier must be a string');
  }
  return '"' + name.replace(/"/g, '""') + '"';
}
