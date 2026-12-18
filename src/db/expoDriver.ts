import type { SQLiteDatabase } from 'expo-sqlite';
import type { SqlDriver, SqlValue } from './driver';

/** Adapts expo-sqlite's async API to the repository's SqlDriver interface. */
export function expoDriver(db: SQLiteDatabase): SqlDriver {
  return {
    exec: (sql) => db.execAsync(sql),
    run: async (sql, params: SqlValue[] = []) => {
      await db.runAsync(sql, params);
    },
    all: <T,>(sql: string, params: SqlValue[] = []) => db.getAllAsync<T>(sql, params),
    first: <T,>(sql: string, params: SqlValue[] = []) => db.getFirstAsync<T>(sql, params),
    transaction: (fn) => db.withTransactionAsync(fn),
  };
}
