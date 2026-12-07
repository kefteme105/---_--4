import { createPool } from '../src/db.js';
import { buildListTasksQuery } from '../src/query-builders.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('Не задан DATABASE_URL. Запустите пример командой npm run report:query.');
  process.exit(1);
}

const query = buildListTasksQuery({ completed: false });
console.log('SQL:\n' + query.text);
console.log('Параметры:', query.values);

const pool = createPool(databaseUrl);
try {
  const result = await pool.query(query);
  console.log('Результат запроса:');
  console.table(result.rows);
} finally {
  await pool.end();
}
