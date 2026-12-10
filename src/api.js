const API_URL = (
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? '' : 'http://127.0.0.1:3001')
).replace(/\/+$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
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

export const api = {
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
