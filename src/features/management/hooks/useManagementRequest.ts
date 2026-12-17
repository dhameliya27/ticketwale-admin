import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../auth/hooks/useAuth';
import { ApiError } from '../../../services/apiClient';

export function useManagementError() {
  const { endSession } = useAuth();
  return useCallback((error: unknown) => {
    if (error instanceof ApiError) {
      if (error.status === 401) endSession();
      return error.message;
    }
    return 'Could not reach the backend. Try again.';
  }, [endSession]);
}

export function useManagementRequest<T>(load: (signal: AbortSignal) => Promise<T>) {
  const getError = useManagementError();
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ load: typeof load; version: number; data?: T; error?: string }>();
  const refresh = () => setVersion((previous) => previous + 1);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then((data) => {
      if (!controller.signal.aborted) setState({ load, version, data });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ load, version, error: getError(error) });
    });
    return () => controller.abort();
  }, [getError, load, version]);

  const current = state?.load === load ? state : undefined;
  return { data: current?.data, error: current?.error, loading: current?.version !== version, refresh };
}
