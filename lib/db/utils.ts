export function quoteIdent(name: string): string {
  if (name.includes('"')) {
    throw new Error('Identifier cannot contain double quotes');
  }
  return `"${name}"`;
}
