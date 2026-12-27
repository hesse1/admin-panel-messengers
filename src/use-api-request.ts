import { useEffect, useState } from 'react'

type RequestResult<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error' }

export function useApiRequest<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0)
  const [completed, setCompleted] = useState<{
    load: typeof load
    attempt: number
    result: RequestResult<T>
  }>()

  useEffect(() => {
    const controller = new AbortController()

    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) {
          setCompleted({ load, attempt, result: { status: 'ready', data } })
        }
      },
      () => {
        if (!controller.signal.aborted) {
          setCompleted({ load, attempt, result: { status: 'error' } })
        }
      },
    )

    return () => controller.abort()
  }, [load, attempt])

  const result: RequestResult<T> = completed?.load === load && completed.attempt === attempt
    ? completed.result
    : { status: 'loading' }

  return { result, retry: () => setAttempt((previous) => previous + 1) }
}
