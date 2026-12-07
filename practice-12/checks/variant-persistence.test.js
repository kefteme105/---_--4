import test from 'node:test';
import assert from 'node:assert/strict';
import { createPool } from '../src/db.js';
import { createPostgresStore } from '../src/store.js';

const connectionString = process.env.DATABASE_URL;
test('вариант 5: перенос 1 → 2 сохраняется после переподключения', { skip: !connectionString }, async () => {
  let pool = createPool(connectionString);
  let store = createPostgresStore(pool);
  let id;
  try {
    const created = await store.createTask({ title: 'Вариант 5: постоянство', priority: 'high', categoryId: 1 });
    id = created.id;
    assert.ok((await store.listTasks({ categoryId: 1 })).some(task => task.id === id));
    await store.updateTask(id, { categoryId: 2 });
    assert.ok(!(await store.listTasks({ categoryId: 1 })).some(task => task.id === id));
    await pool.end();
    pool = createPool(connectionString);
    store = createPostgresStore(pool);
    assert.equal((await store.getTask(id)).categoryId, 2);
  } finally {
    if (id) await store.deleteTask(id);
    await pool.end();
  }
});
