import { useEffect, useMemo, useState } from 'react';
import {
  createApi,
  normalizeApiUrl,
  DEFAULT_API_URL
} from './api.js';

const API_STORAGE_KEY = 'gamevault-api-url';

function getSavedApiUrl() {
  try {
    return normalizeApiUrl(
      localStorage.getItem(API_STORAGE_KEY) ?? DEFAULT_API_URL
    );
  } catch {
    return normalizeApiUrl(DEFAULT_API_URL);
  }
}

const STATUSES = {
  planned: 'В планах',
  playing: 'В процессе',
  completed: 'Пройдено'
};

const EMPTY_FORM = {
  title: '',
  genre: '',
  platform: '',
  rating: '',
  status: 'planned'
};

export default function App() {
  const [apiUrl, setApiUrl] = useState(getSavedApiUrl);
  const [apiDraft, setApiDraft] = useState(apiUrl);
  const [settingsError, setSettingsError] = useState('');

  const api = useMemo(() => createApi(apiUrl), [apiUrl]);
  const [games, setGames] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    api.getGames(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          setGames(data);
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setLoadError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [api, reload]);

  const query = search.trim().toLowerCase();

  const filteredGames = games.filter(game => {
    const matchesSearch = [
      game.title,
      game.genre,
      game.platform
    ].some(value => value.toLowerCase().includes(query));

    return matchesSearch &&
      (filter === 'all' || game.status === filter);
  });

  const completed = games.filter(
    game => game.status === 'completed'
  ).length;

  const playing = games.filter(
    game => game.status === 'playing'
  ).length;

  const rated = games.filter(
    game => typeof game.rating === 'number'
  );

  const average = rated.length
    ? (rated.reduce((sum, game) => sum + game.rating, 0)
      / rated.length).toFixed(1)
    : '0.0';

  function changeField(event) {
    const { name, value } = event.target;
    setForm(previous => ({ ...previous, [name]: value }));
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setError('');
  }

  function retry() {
    setLoadError('');
    setLoading(true);
    setReload(previous => previous + 1);
  }

  function applyApiSettings(value, reset = false) {
    try {
      const normalized = normalizeApiUrl(value);

      if (reset) {
        localStorage.removeItem(API_STORAGE_KEY);
      } else {
        localStorage.setItem(API_STORAGE_KEY, normalized);
      }

      setApiUrl(normalized);
      setApiDraft(normalized);
      setSettingsError('');
      setGames([]);
      resetForm();
      retry();
    } catch (err) {
      setSettingsError(err.message);
    }
  }

  function editGame(game) {
    setEditingId(game.id);
    setForm({
      title: game.title,
      genre: game.genre,
      platform: game.platform,
      rating: game.rating ?? '',
      status: game.status
    });
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submitGame(event) {
    event.preventDefault();
    setError('');
    setSaving(true);

    const payload = {
      title: form.title.trim(),
      genre: form.genre.trim(),
      platform: form.platform.trim(),
      rating: form.rating === '' ? null : Number(form.rating),
      status: form.status
    };

    try {
      if (editingId) {
        const updated = await api.updateGame(editingId, payload);

        setGames(previous => previous.map(game =>
          game.id === editingId ? updated : game
        ));
      } else {
        const created = await api.createGame(payload);
        setGames(previous => [...previous, created]);
      }

      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteGame(game) {
    if (!window.confirm(`Удалить игру "${game.title}"?`)) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      await api.deleteGame(game.id);

      setGames(previous => previous.filter(
        item => item.id !== game.id
      ));

      if (editingId === game.id) {
        resetForm();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <div className="logo">GV</div>
          <div>
            <h1>GameVault<span>.</span></h1>
            <p>Твоя персональная игровая коллекция</p>
          </div>
        </div>

        <div className="connection">
          <span className={`dot ${
            loading ? 'pending' : loadError ? 'offline' : 'online'
          }`} />
          {loading ? 'Подключение' :
            loadError ? 'API недоступен' : 'API подключён'}
        </div>
      </header>

      <main className="container">
        <section className="hero">
          <div className="eyebrow">YOUR GAMING UNIVERSE</div>
          <h2>Твоя коллекция.<br />Твои правила.</h2>
          <p>
            Собирай любимые игры, следи за прогрессом
            и оценивай пройденные приключения.
          </p>
        </section>

        <section className="panel api-settings">
          <h2>Настройки подключения</h2>

          <form onSubmit={event => {
            event.preventDefault();
            applyApiSettings(apiDraft);
          }}>
            <fieldset disabled={saving}>
              <label>
                Адрес REST API
                <input
                  value={apiDraft}
                  onChange={event => setApiDraft(event.target.value)}
                  placeholder="http://127.0.0.1:3001"
                />
              </label>

              <p className="api-hint">
                Пустое поле  подключение через текущий сервер.
                Для удалённого backend укажи его адрес.
              </p>

              <div className="form-actions">
                <button className="primary" type="submit">
                  Сохранить и подключиться
                </button>

                <button className="secondary" type="button"
                  onClick={() => applyApiSettings(DEFAULT_API_URL, true)}>
                  Сбросить настройки
                </button>
              </div>
            </fieldset>
          </form>

          {settingsError && (
            <p className="error" role="alert">{settingsError}</p>
          )}
        </section>

        <section className="stats">
          <div className="stat">
            <span>Всего игр</span>
            <strong>{games.length}</strong>
          </div>
          <div className="stat">
            <span>В процессе</span>
            <strong>{playing}</strong>
          </div>
          <div className="stat">
            <span>Пройдено</span>
            <strong>{completed}</strong>
          </div>
          <div className="stat">
            <span>Средний рейтинг</span>
            <strong>{average}</strong>
          </div>
        </section>

        <section className="panel">
          <h2>{editingId ? 'Редактирование игры' : 'Добавить игру'}</h2>

          <form onSubmit={submitGame}>
            <fieldset disabled={saving || loading || Boolean(loadError)}>
              <div className="form-grid">
                <label>
                  Название
                  <input name="title" value={form.title}
                    onChange={changeField}
                    placeholder="Cyberpunk 2077" required />
                </label>

                <label>
                  Жанр
                  <input name="genre" value={form.genre}
                    onChange={changeField}
                    placeholder="RPG" required />
                </label>

                <label>
                  Платформа
                  <input name="platform" value={form.platform}
                    onChange={changeField}
                    placeholder="PC" required />
                </label>

                <label>
                  Рейтинг
                  <input name="rating" type="number"
                    min="0" max="10" step="0.1"
                    value={form.rating}
                    onChange={changeField}
                    placeholder="0-10" />
                </label>

                <label>
                  Статус
                  <select name="status" value={form.status}
                    onChange={changeField}>
                    {Object.entries(STATUSES).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="form-actions">
                <button className="primary" type="submit">
                  {saving ? 'Сохранение...' :
                    editingId ? 'Сохранить изменения' : '+ Добавить игру'}
                </button>

                {editingId && (
                  <button type="button" className="secondary"
                    onClick={resetForm}>
                    Отмена
                  </button>
                )}
              </div>
            </fieldset>
          </form>

          {error && <p className="error" role="alert">{error}</p>}
        </section>

        <section className="collection">
          <div className="collection-header">
            <h2>Моя коллекция <span>{filteredGames.length}</span></h2>

            <div className="filters">
              <input aria-label="Поиск игр"
                placeholder="Поиск игр..."
                value={search}
                onChange={event => setSearch(event.target.value)} />

              <select aria-label="Фильтр по статусу"
                value={filter}
                onChange={event => setFilter(event.target.value)}>
                <option value="all">Все статусы</option>
                {Object.entries(STATUSES).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="empty">Загрузка коллекции...</div>
          ) : loadError ? (
            <div className="empty">
              <p>Не удалось подключиться к backend.</p>
              <p>{loadError}</p>
              <button className="primary" onClick={retry}>
                Повторить
              </button>
            </div>
          ) : filteredGames.length === 0 ? (
            <div className="empty">
              {games.length === 0
                ? 'Коллекция пока пуста. Добавь свою первую игру!'
                : 'По заданным параметрам ничего не найдено.'}
            </div>
          ) : (
            <div className="games-grid">
              {filteredGames.map(game => (
                <article className="game-card" key={game.id}>
                  <div className="card-cover">
                    <div className="game-letter">
                      {game.title.charAt(0).toUpperCase()}
                    </div>
                    <span className={`status ${game.status}`}>
                      {STATUSES[game.status]}
                    </span>
                  </div>

                  <div className="card-body">
                    <h3>{game.title}</h3>
                    <div className="tags">
                      <span>{game.genre}</span>
                      <span>{game.platform}</span>
                    </div>

                    <div className="rating">
                       {game.rating ?? 'Без оценки'}
                      {game.rating != null && ' / 10'}
                    </div>

                    <div className="card-actions">
                      <button className="secondary" disabled={saving}
                        onClick={() => editGame(game)}>
                        Изменить
                      </button>
                      <button className="danger" disabled={saving}
                        onClick={() => deleteGame(game)}>
                        Удалить
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer>
        GameVault  DevOps Lab 7  React + REST API
      </footer>
    </div>
  );
}
