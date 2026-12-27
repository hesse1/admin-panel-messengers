export type MessageRole = 'user' | 'assistant'

export type Dialog = {
  chatId: string
  name: string
  username: string | null
  lastMessage: {
    preview: string
    sentAt: string
    role: MessageRole
  }
}

export type Message = {
  chatId: string
  telegramMessageId: string
  role: MessageRole
  author: {
    name: string
    username: string | null
  }
  text: string
  sentAt: string
}

export type Pagination = {
  page: number
  pageSize: 5
  totalItems: number
  totalPages: number
}

export type DialogsResponse = {
  dialogs: Dialog[]
}

export type MessagesResponse = {
  messages: Message[]
  pagination: Pagination
}

export type AdminApiErrorCode =
  | 'INVALID_QUERY'
  | 'METHOD_NOT_ALLOWED'
  | 'DATA_UNAVAILABLE'
  | 'INTERNAL_ERROR'

type ErrorResponse = {
  error: {
    code: AdminApiErrorCode
    message: string
  }
}

export class AdminApiError extends Error {
  readonly status: number
  readonly code?: AdminApiErrorCode

  constructor(message: string, status: number, code?: AdminApiErrorCode) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
    this.code = code
  }
}

type GetMessagesOptions = {
  page?: number
  chatId?: string
  signal?: AbortSignal
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '')
  if (!baseUrl) {
    throw new Error('Укажите VITE_API_BASE_URL в переменных окружения.')
  }

  const response = await fetch(`${baseUrl}/${path}`, {
    headers: { Accept: 'application/json' },
    credentials: 'omit',
    signal,
  })

  if (!response.ok) {
    const body: ErrorResponse | null = await response.json().catch(() => null)
    throw new AdminApiError(
      body?.error?.message || `Ошибка API (HTTP ${response.status}).`,
      response.status,
      body?.error?.code,
    )
  }

  return response.json()
}

export function getDialogs(signal?: AbortSignal): Promise<DialogsResponse> {
  return getJson('get-dialogs', signal)
}

export function getMessages({
  page,
  chatId,
  signal,
}: GetMessagesOptions = {}): Promise<MessagesResponse> {
  const params = new URLSearchParams()
  if (page !== undefined) params.set('page', String(page))
  if (chatId !== undefined) params.set('chatId', chatId)

  const query = params.toString()
  const path = query ? `get-messages?${query}` : 'get-messages'
  return getJson(path, signal)
}
