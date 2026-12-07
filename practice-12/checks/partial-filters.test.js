import test from 'node:test';
import assert from 'node:assert/strict';
import { buildListTasksQuery } from '../src/query-builders.js';

test('частичный фильтр completed:false не добавляет undefined в SQL', () => {
  const query = buildListTasksQuery({ completed: false });
  assert.deepEqual(query.values, [false]);
  assert.match(query.text, /WHERE completed = \$1/);
  assert.doesNotMatch(query.text, /priority =|category_id =/);
});
