import { useCallback, useState } from 'react';
import { getDialogs, getMessages, type Dialog, type Message } from './api/admin-api';
import { useApiRequest } from './use-api-request';
import './App.css';

const allDialogsLabel = 'Все диалоги';
const loadError = 'Не удалось загрузить данные, попробуйте позже';
const dateTime = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

function getDialogLabels(dialogs: Dialog[]): Map<string, string> {
  const labelsById = new Map<string, string>();
  const labelCounts = new Map<string, number>();

  for (const { chatId, name, username } of dialogs) {
    const label = username ? `${name} @${username}` : name;
    labelsById.set(chatId, label);
    labelCounts.set(label, (labelCounts.get(label) ?? 0) + 1);
  }

  for (const [chatId, label] of labelsById) {
    if ((labelCounts.get(label) ?? 0) > 1) {
      labelsById.set(chatId, `${label} (чат ${chatId})`);
    }
  }

  return labelsById;
}

function Avatar({ name }: { name?: string }) {
  return (
    <span className={name ? 'avatar' : 'avatar avatar-all'} aria-hidden="true">
      {name ? (
        name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((word) => Array.from(word)[0])
          .join('')
      ) : (
        <span className="chat-icon" />
      )}
    </span>
  );
}

function Notice({ text, retry }: { text: string; retry?: () => void }) {
  return (
    <div className="notice">
      <p role={retry ? 'alert' : 'status'}>{text}</p>
      {retry && (
        <button className="action" type="button" onClick={retry}>
          Повторить
        </button>
      )}
    </div>
  );
}

function MessagePhoto({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <p className="message-photo-error">Не удалось загрузить фото</p>;
  }

  return (
    <img
      className="message-photo"
      src={src}
      alt="Фото из сообщения"
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

function MessageContent({ text, isAssistant }: { text: string; isAssistant: boolean }) {
  const photo = isAssistant
    ? text.trim().match(/^\[фото\]\s+(https?\\?:\/\/\S+)(?:\s+([\s\S]+))?$/i)
    : null;

  if (!photo) {
    return <p className="message-text">{text}</p>;
  }

  const [, url, caption] = photo;
  const src = url.replace('\\:', ':');

  return (
    <>
      <MessagePhoto key={src} src={src} />
      {caption && <p className="message-text message-caption">{caption}</p>}
    </>
  );
}

function MessageBubble({
  message,
  dialogLabel,
}: {
  message: Message;
  dialogLabel?: string;
}) {
  const isAssistant = message.role === 'assistant';

  return (
    <li className={isAssistant ? 'message message-assistant' : 'message'}>
      {dialogLabel && <div className="message-dialog">{dialogLabel}</div>}
      <div className="bubble">
        <div className="message-meta">
          <span className="message-author">
            <strong>{message.author.name}</strong>
            {message.author.username && <span>@{message.author.username}</span>}
          </span>
          <time dateTime={message.sentAt}>
            {dateTime.format(new Date(message.sentAt))}
          </time>
        </div>
        <MessageContent text={message.text} isAssistant={isAssistant} />
      </div>
    </li>
  );
}

function App() {
  const [isDark, setIsDark] = useState(
    () => document.documentElement.dataset.theme === 'dark',
  );
  const [chatId, setChatId] = useState<string>();
  const [page, setPage] = useState(1);
  const { result: dialogsResult, retry: retryDialogs } =
    useApiRequest(getDialogs);
  const loadMessages = useCallback(
    (signal: AbortSignal) => getMessages({ chatId, page, signal }),
    [chatId, page],
  );
  const { result: messagesResult, retry: retryMessages } =
    useApiRequest(loadMessages);

  const dialogs =
    dialogsResult.status === 'ready' ? dialogsResult.data.dialogs : [];
  const dialogsById = new Map(dialogs.map((dialog) => [dialog.chatId, dialog]));
  const dialogLabels = getDialogLabels(dialogs);
  const selected = chatId === undefined ? undefined : dialogsById.get(chatId);
  const title =
    chatId === undefined
      ? allDialogsLabel
      : (selected?.name ?? `Чат ${chatId}`);
  const pagination =
    messagesResult.status === 'ready'
      ? messagesResult.data.pagination
      : undefined;

  function toggleTheme() {
    const nextTheme = isDark ? 'light' : 'dark';
    document.documentElement.dataset.theme = nextTheme;
    setIsDark(!isDark);

    try {
      localStorage.setItem('theme', nextTheme);
    } catch {
      // The theme still applies for the current page.
    }
  }

  function selectDialog(nextChatId?: string) {
    setChatId(nextChatId);
    setPage(1);
  }

  return (
    <>
      <header className="top-bar">
        <div className="top-bar-inner">
          <span className="app-mark" aria-hidden="true">
            <span className="chat-icon" />
          </span>
          <h1>Админ-панель</h1>
          <button
            className="theme-toggle"
            type="button"
            role="switch"
            aria-checked={isDark}
            onClick={toggleTheme}
          >
            Тёмная тема
            <span className="theme-toggle-track" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="workspace">
        <aside className="sidebar" aria-labelledby="dialogs-title">
          <header className="sidebar-heading">
            <h2 id="dialogs-title">Диалоги</h2>
          </header>
          <div
            className="dialog-list-wrap"
            aria-busy={dialogsResult.status === 'loading'}
          >
            <ul className="dialog-list">
              <li>
                <button
                  className="dialog"
                  type="button"
                  aria-pressed={chatId === undefined}
                  onClick={() => selectDialog()}
                >
                  <Avatar />
                  <span className="dialog-name">{allDialogsLabel}</span>
                </button>
              </li>
              {dialogs.map((dialog) => (
                <li key={dialog.chatId}>
                  <button
                    className="dialog"
                    type="button"
                    aria-pressed={chatId === dialog.chatId}
                    onClick={() => selectDialog(dialog.chatId)}
                  >
                    <Avatar name={dialog.name} />
                    <span className="dialog-details">
                      <span className="dialog-first-line">
                        <span className="dialog-name">{dialog.name}</span>
                        <time dateTime={dialog.lastMessage.sentAt}>
                          {dateTime.format(new Date(dialog.lastMessage.sentAt))}
                        </time>
                      </span>
                      {dialog.username && (
                        <span className="dialog-username">
                          @{dialog.username}
                        </span>
                      )}
                      <span className="dialog-preview">
                        {dialog.lastMessage.preview}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {dialogsResult.status === 'loading' && (
              <Notice text="Загрузка диалогов…" />
            )}
            {dialogsResult.status === 'error' && (
              <Notice text={loadError} retry={retryDialogs} />
            )}
            {dialogsResult.status === 'ready' && dialogs.length === 0 && (
              <Notice text="Диалогов пока нет" />
            )}
          </div>
        </aside>

        <section className="thread" aria-labelledby="thread-title">
          <header className="thread-heading">
            <Avatar name={chatId === undefined ? undefined : title} />
            <div className="thread-identity">
              <h2 id="thread-title">{title}</h2>
              {selected?.username && (
                <span className="thread-username">@{selected.username}</span>
              )}
            </div>
          </header>

          <div
            className="thread-body"
            aria-busy={messagesResult.status === 'loading'}
          >
            {messagesResult.status === 'loading' && (
              <Notice text="Загрузка сообщений…" />
            )}
            {messagesResult.status === 'error' && (
              <Notice text={loadError} retry={retryMessages} />
            )}
            {messagesResult.status === 'ready' &&
              (messagesResult.data.messages.length === 0 ? (
                <Notice text="Сообщений пока нет" />
              ) : (
                <ol className="messages" aria-label="Сообщения">
                  {messagesResult.data.messages.map((message) => (
                    <MessageBubble
                      key={`${message.chatId}:${message.telegramMessageId}`}
                      message={message}
                      dialogLabel={
                        chatId === undefined
                          ? (dialogLabels.get(message.chatId) ?? `Чат ${message.chatId}`)
                          : undefined
                      }
                    />
                  ))}
                </ol>
              ))}
          </div>

          {pagination && pagination.totalPages > 0 && (
            <nav className="pagination" aria-label="Страницы сообщений">
              <button
                className="action"
                type="button"
                aria-label="Назад"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                &lt;
              </button>
              <span className="page-count">
                Страница {pagination.page} из {pagination.totalPages}
              </span>
              <button
                className="action"
                type="button"
                aria-label="Вперёд"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage(page + 1)}
              >
                &gt;
              </button>
            </nav>
          )}
        </section>
      </main>
    </>
  );
}

export default App;
