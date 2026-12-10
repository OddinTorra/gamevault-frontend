export const DEFAULT_API_URL =
  import.meta.env.VITE_API_URL ??
  (globalThis.location?.hostname?.endsWith('.github.io')
    ? 'http://127.0.0.1:3001'
    : '');

export function normalizeApiUrl(value) {
  const url = value.trim();

  if (!url) {
    return '';
  }

  if (!/^https?:\/\//i.test(url)) {
    throw new Error('Укажите адрес с http:// или https://');
  }

  const parsed = new URL(url);

  if (parsed.username || parsed.password ||
      parsed.search || parsed.hash) {
    throw new Error('Некорректный адрес API');
  }

  return parsed.href.replace(/\/+$/, '');
}

export function createApi(baseUrl = DEFAULT_API_URL) {
  const apiUrl = normalizeApiUrl(baseUrl);

  async function request(path, options = {}) {
    const response = await fetch(`${apiUrl}${path}`, {
      ...options,
      headers: {
        ...(options.body
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...options.headers
      }
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || `HTTP ${response.status}`);
    }

    if (response.status === 204) {
      return null;
    }

    return response.json();
  }

  return {
    health: () => request('/health'),

    getGames: (signal) =>
      request('/api/games', { signal }),

    createGame: (game) =>
      request('/api/games', {
        method: 'POST',
        body: JSON.stringify(game)
      }),

    updateGame: (id, game) =>
      request(`/api/games/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify(game)
      }),

    deleteGame: (id) =>
      request(`/api/games/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      })
  };
}

export const api = createApi();
