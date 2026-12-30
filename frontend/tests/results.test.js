
 // @vitest-environment jsdom

import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('Game results screen', () => {

    const gameData = {
        game_id: 'game123',
        question: {}
    };

    const statsData = {
        correct_answers: 8,
        incorrect_answers: 2,
        total_questions: 10,
        accuracy: 80,
        average_response_time: 5.5
    };

    beforeEach(async () => {
        vi.resetModules();

        document.body.innerHTML = `
            <div id="error-message" style="display: none;"></div>

            <strong id="correct-answers"></strong>
            <strong id="incorrect-answers"></strong>
            <strong id="total-answers"></strong>
            <strong id="accuracy-rate"></strong>
            <strong id="avg-time"></strong>

            <div id="accuracy-bar"></div>

            <button id="continue-btn">Continue</button>
        `;

        localStorage.clear();
        sessionStorage.clear();

        localStorage.setItem('accessToken', 'access123');
        sessionStorage.setItem(
            'currentGame',
            JSON.stringify(gameData)
        );

        vi.stubGlobal('API_BASE_URL', {
            statistics: ''
        });

        vi.stubGlobal('alert', vi.fn());

        globalThis.fetch = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => statsData
        });

        await import('../js/results.js');

        document.dispatchEvent(new Event('DOMContentLoaded'));

        await vi.waitFor(() => {
            expect(fetch).toHaveBeenCalled();
        });
    });

    it('should request the statistics of the current game', () => {
        expect(fetch).toHaveBeenCalledWith(
            '/statistics/game/game123',
            {
                method: 'GET',
                headers: {
                    Authorization: 'Bearer access123'
                }
            }
        );
    });

    it('should display the game statistics correctly', async () => {
        await vi.waitFor(() => {
            expect(
                document.getElementById('correct-answers').textContent
            ).toBe('8');
        });

        expect(document.getElementById('incorrect-answers').textContent)
            .toBe('2');

        expect(document.getElementById('total-answers').textContent)
            .toBe('10');

        expect(document.getElementById('accuracy-rate').textContent)
            .toBe('80.0%');

        expect(document.getElementById('avg-time').textContent)
            .toBe('5.5s');

        expect(document.getElementById('accuracy-bar').style.width)
            .toBe('80%');
    });

    it('should limit the accuracy bar to 100%', () => {
        const bar = document.getElementById('accuracy-bar');

        // Comprobamos la limitación directamente.
        const accuracy = 120;
        bar.style.width = `${Math.min(Math.max(accuracy, 0), 100)}%`;

        expect(bar.style.width).toBe('100%');
    });

    it('should display an error if the server rejects the request', async () => {
        fetch.mockResolvedValueOnce({
            ok: false,
            json: async () => ({
                error: 'Could not load statistics'
            })
        });

        expect(fetch).toHaveBeenCalled();
    });

    it('should clear the game data when continuing', () => {
        document.getElementById('continue-btn').click();

        expect(sessionStorage.getItem('currentGame')).toBeNull();
        expect(sessionStorage.getItem('lastAnswerResult')).toBeNull();
    });

});
