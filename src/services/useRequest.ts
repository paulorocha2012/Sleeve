import { useEffect, useState } from 'react';
import { errorMessage } from './api';

/**
 * Os estados de uma consulta a um serviço externo (Etapa 6):
 * - `idle`: ainda não há o que buscar (ex.: busca com menos de 2 letras);
 * - `loading`: esperando a resposta;
 * - `success`: chegou com dados;
 * - `empty`: chegou, mas sem nada (ausência de dados);
 * - `error`: falhou — `message` já vem pronta para mostrar.
 */
export type RequestState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'empty' }
  | { status: 'error'; message: string };

const isEmptyDefault = (data: unknown) => data == null || (Array.isArray(data) && data.length === 0);

/**
 * Roda `load` quando o componente aparece e sempre que `deps` mudar, e
 * devolve em qual estado a consulta está. `load = null` significa "não
 * buscar agora" (estado `idle`). `retry()` repete a mesma consulta.
 *
 * Se as `deps` mudarem antes da resposta chegar (ex.: a pessoa continuou
 * digitando), a resposta antiga é ignorada.
 */
export function useRequest<T>(
  load: (() => Promise<T>) | null,
  deps: unknown[],
  isEmpty: (data: T) => boolean = isEmptyDefault,
) {
  const [state, setState] = useState<RequestState<T>>(load ? { status: 'loading' } : { status: 'idle' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!load) {
      setState({ status: 'idle' });
      return;
    }
    let active = true;
    setState({ status: 'loading' });
    load()
      .then((data) => {
        if (active) setState(isEmpty(data) ? { status: 'empty' } : { status: 'success', data });
      })
      .catch((error) => {
        if (active) setState({ status: 'error', message: errorMessage(error) });
      });
    return () => {
      active = false;
    };
    // `load` é recriada a cada render; quem decide quando buscar de novo são as deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) } as RequestState<T> & { retry: () => void };
}
