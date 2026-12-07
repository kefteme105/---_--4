-- Дополнение для КР4: created_at хранит фактическое время вставки.
-- Для исходного набора это время загрузки seed, а не выдуманная история.
SELECT id, title, priority, completed, created_at
FROM public.tasks
WHERE completed = false AND priority = 'high'
ORDER BY created_at, id;
