
 // @vitest-environment jsdom

import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('Game creation', () => {

    beforeEach(async () => {
        vi.resetModules();

        document.body.innerHTML = `
            <select id="difficulty">
                <option value="">Random</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
            </select>

            <select id="category">
                <option value="">Random</option>
                <option value="9">General Knowledge</option>
                <option value="18">Science: Computers</option>
            </select>

            <button id="new-game-btn">New Game</button>
        `;

        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem('accessToken', 'access123');

        vi.stubGlobal('API_BASE_URL', { game: '' });
        vi.stubGlobal('alert', vi.fn());

        globalThis.fetch = vi.fn();

        await import('../js/game.js');
    });

    it('should create a game with the selected filters', async () => {
        document.getElementById('difficulty').value = 'hard';
        document.getElementById('category').value = '18';

        const gameData = {
            game_id: 'game123',
            question: {
                question_id: 'question1',
                question: 'Example question'
            }
        };

        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => gameData
        });

        document.getElementById('new-game-btn').click();

        await vi.waitFor(() => {
            expect(
                sessionStorage.getItem('currentGame')
            ).not.toBeNull();
        });

        const [url, options] = fetch.mock.calls[0];

        expect(url).toBe('/game/');
        expect(options.method).toBe('POST');
        expect(options.headers).toEqual({
            'Content-Type': 'application/json',
            Authorization: 'Bearer access123'
        });
        expect(JSON.parse(options.body)).toEqual({
            difficulty: 'hard',
            category: 18
        });

        expect(JSON.parse(sessionStorage.getItem('currentGame')))
            .toEqual(gameData);
    });

    it('should create a game without filters when random is selected', async () => {
        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                game_id: 'game456',
                question: {}
            })
        });

        document.getElementById('new-game-btn').click();

        await vi.waitFor(() => {
            expect(
                sessionStorage.getItem('currentGame')
            ).not.toBeNull();
        });

        const options = fetch.mock.calls[0][1];

        expect(JSON.parse(options.body)).toEqual({});
    });

    
    it('should display an error if game creation fails', async () => {
        fetch.mockResolvedValueOnce({
            ok: false,
            json: async () => ({
                error: 'Could not create game'
            })
        });

        document.getElementById('new-game-btn').click();

        await vi.waitFor(() => {
            expect(alert).toHaveBeenCalledWith('Could not create game');
        });

        expect(sessionStorage.getItem('currentGame')).toBeNull();
    });

    it('should display an error if the server cannot be reached', async () => {
        fetch.mockRejectedValueOnce(new Error('Network error'));

        document.getElementById('new-game-btn').click();

        await vi.waitFor(() => {
            expect(alert).toHaveBeenCalledWith('Network error');
        });
    });

});
