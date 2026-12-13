/** A failure that stops the import. `file` names the input at fault (PLAN 1a AC1). */
export class ImportError extends Error {
  readonly file: string | undefined;

  constructor(message: string, file?: string) {
    super(file ? `${file}: ${message}` : message);
    this.name = 'ImportError';
    this.file = file;
  }
}
