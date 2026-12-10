import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { api } from '../src/api.js';

describe('GameVault REST API client', () => {
  let fetchMock;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function mockResponse(data, status = 200) {
    fetchMock.mockResolvedValue({
      ok: status >= 200 && status < 300,
      status,
      json: async () => data
    });
  }

  it('checks backend health', async () => {
    mockResponse({ status: 'ok' });

    expect(await api.health()).toEqual({ status: 'ok' });
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/health$/);
  });

  it('loads game collection', async () => {
    const games = [{ id: 1, title: 'Red Dead Redemption 2' }];
    mockResponse(games);

    expect(await api.getGames()).toEqual(games);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/games$/);
  });

  it('creates a new game', async () => {
    const game = { title: 'Cyberpunk 2077' };
    mockResponse({ id: 1, ...game }, 201);

    expect(await api.createGame(game)).toEqual({ id: 1, ...game });
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify(game)
    });
  });

  it('updates an existing game', async () => {
    const game = { rating: 10 };
    mockResponse({ id: 1, ...game });

    expect(await api.updateGame(1, game)).toEqual({ id: 1, ...game });
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/games\/1$/);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: 'PUT',
      body: JSON.stringify(game)
    });
  });

  it('deletes a game', async () => {
    mockResponse(null, 204);

    expect(await api.deleteGame(1)).toBeNull();
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/games\/1$/);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: 'DELETE'
    });
  });

  it('handles API errors', async () => {
    mockResponse({ error: 'Game not found' }, 404);

    await expect(api.getGames()).rejects.toThrow('Game not found');
  });
});
