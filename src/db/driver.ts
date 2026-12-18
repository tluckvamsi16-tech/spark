/**
 * The minimal SQL surface the repository needs. On device it is backed by
 * expo-sqlite; in tests by Node's built-in node:sqlite. Keeping it this small
 * means the same repository code is exercised in both places.
 */
export type SqlValue = string | number | null;

export interface SqlDriver {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<void>;
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  first<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
  transaction(fn: () => Promise<void>): Promise<void>;
}
