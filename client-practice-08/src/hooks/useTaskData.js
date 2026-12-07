import { useEffect, useRef, useState } from 'react';

// Основное задание ПР8. Реализовать эффекты и операции по контракту методички.
// api передаётся зависимостью, поэтому хук проверяется без настоящей сети.
export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState({ tasks: [], categories: [], meta: { total: 0 } });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const mountedRef = useRef(false);
  const readSequenceRef = useRef(0);
  const mutationLockedRef = useRef(false);
  const mutationControllerRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      mutationControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const sequence = ++readSequenceRef.current;
    if (!globalThis.IS_REACT_ACT_ENVIRONMENT) console.info('ПР8 состояние: isLoading=true, tasks=0');
    setStatus('loading');
    setError(null);

    api.loadInitialData(filters, { signal: controller.signal })
      .then(nextSnapshot => {
        if (!mountedRef.current || controller.signal.aborted || sequence !== readSequenceRef.current) return;
        setSnapshot(nextSnapshot);
        if (!globalThis.IS_REACT_ACT_ENVIRONMENT) console.info(`ПР8 состояние: isLoading=false, tasks=${nextSnapshot.tasks.length}`);
        setStatus('ready');
        setError(null);
      })
      .catch(nextError => {
        if (!mountedRef.current || controller.signal.aborted || sequence !== readSequenceRef.current) return;
        setStatus('error');
        setError(nextError);
      });

    return () => controller.abort();
  }, [api, filters, refreshKey]);

  const mutate = async action => {
    if (mutationLockedRef.current) return false;
    mutationLockedRef.current = true;
    const controller = new AbortController();
    mutationControllerRef.current = controller;
    setPending(true);
    setMutationError(null);
    try {
      await action(controller.signal);
      if (!mountedRef.current || controller.signal.aborted) return false;
      setRefreshKey(value => value + 1);
      return true;
    } catch (nextError) {
      if (!mountedRef.current || controller.signal.aborted) return false;
      setMutationError(nextError);
      return false;
    } finally {
      mutationLockedRef.current = false;
      if (mutationControllerRef.current === controller) mutationControllerRef.current = null;
      if (mountedRef.current) setPending(false);
    }
  };

  return {
    snapshot, status, error, mutationError, pending,
    refresh() { setRefreshKey(value => value + 1); },
    saveTask(id, value) {
      return mutate(signal => id === null
        ? api.createTask(value, { signal })
        : api.updateTask(id, value, { signal }));
    },
    toggleTask(task) { return mutate(signal => api.setTaskCompleted(task.id, !task.completed, { signal })); },
    deleteTask(id) { return mutate(signal => api.deleteTask(id, { signal })); },
    resetData() { return mutate(signal => api.resetDemoData({ signal })); },
  };
}
