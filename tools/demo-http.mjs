import assert from 'node:assert/strict';
const base = process.argv[2] ?? 'http://127.0.0.1:5510/api';
async function request(method, route, body) {
  const response = await fetch(base + route, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  console.log(`${method} ${route} → ${response.status} ${response.statusText}`);
  if (response.headers.has('Location')) console.log('Location:', response.headers.get('Location'));
  if (text) console.log(JSON.stringify(JSON.parse(text), null, 2));
  return { status: response.status, body: text ? JSON.parse(text) : null };
}
const created = await request('POST', '/tasks', { title: 'Защита КР4, вариант 5', priority: 'high', categoryId: 1 });
assert.equal(created.status, 201);
const id = created.body.data.id;
const patch = await request('PATCH', `/tasks/${id}`, { categoryId: 2 });
assert.equal(patch.status, 200);
assert.equal(patch.body.data.categoryId, 2);
const filtered = await fetch(base + '/tasks?categoryId=1').then(res => res.json());
assert.ok(!filtered.data.some(task => task.id === id));
console.log('Проверка: перенесённая задача отсутствует в категории 1 — PASS');
await request('GET', `/tasks/${id}`);
const invalid = await request('PATCH', `/tasks/${id}`, { title: '   ' });
assert.equal(invalid.status, 400);
assert.equal((await fetch(base + `/tasks/${id}`).then(res => res.json())).data.title, 'Защита КР4, вариант 5');
assert.equal((await request('DELETE', `/tasks/${id}`)).status, 204);
console.log('CRUD и вариант 5: PASS');
