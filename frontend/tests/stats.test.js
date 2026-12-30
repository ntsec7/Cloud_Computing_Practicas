
// @vitest-environment jsdom

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';

let registeredListeners = [];
let originalAddEventListener;

describe('User statistics', () => {

    const statsData = {
        correct_answers: 15,
        incorrect_answers: 5,
        total_questions: 20,
        accuracy: 75,
        average_response_time: 4.5
    };

    beforeEach(async () => {
        vi.resetModules();
        registeredListeners = [];

        originalAddEventListener = document.addEventListener.bind(document);

        vi.spyOn(document, 'addEventListener').mockImplementation(
            (type, listener, options) => {
                if (type === 'DOMContentLoaded') {
                    registeredListeners.push(listener);
                }

                return originalAddEventListener(type, listener, options);
            }
        );

        document.body.innerHTML = `
            <strong id="correct-answers">0</strong>
            <strong id="incorrect-answers">0</strong>
            <strong id="total-answers">0</strong>
            <strong id="accuracy-rate">0%</strong>
            <strong id="avg-time">0.0s</strong>
            <div id="accuracy-bar"></div>
            <div id="stats-error" style="display: none;"></div>
        `;

        localStorage.clear();
        localStorage.setItem('accessToken', 'access123');
        localStorage.setItem('userId', 'user123');

        vi.stubGlobal('API_BASE_URL', {
            login: '',
            statistics: ''
        });

        globalThis.fetch = vi.fn();

        await import('../js/stats.js');
    });

    afterEach(() => {
        registeredListeners.forEach(listener => {
            document.removeEventListener('DOMContentLoaded', listener);
        });

        vi.restoreAllMocks();
    });

    it('should load and display user statistics', async () => {
        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => statsData
        });

        document.dispatchEvent(new Event('DOMContentLoaded'));

        await vi.waitFor(() => {
            expect(
                document.getElementById('correct-answers').textContent
            ).toBe('15');
        });

        expect(document.getElementById('incorrect-answers').textContent)
            .toBe('5');

        expect(document.getElementById('total-answers').textContent)
            .toBe('20');

        expect(document.getElementById('accuracy-rate').textContent)
            .toBe('75.0%');

        expect(document.getElementById('avg-time').textContent)
            .toBe('4.5s');

        expect(document.getElementById('accuracy-bar').style.width)
            .toBe('75%');

        expect(fetch).toHaveBeenCalledWith(
            '/statistics/user/user123',
            {
                headers: {
                    Authorization: 'Bearer access123'
                }
            }
        );
    });

    

    it('should obtain the user ID if it is not stored', async () => {
        localStorage.removeItem('userId');

        fetch
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    user_id: 'user456'
                })
            })
            .mockResolvedValueOnce({
                ok: true,
                json: async () => statsData
            });

        document.dispatchEvent(new Event('DOMContentLoaded'));

        await vi.waitFor(() => {
            expect(fetch).toHaveBeenCalledTimes(2);
        });

        expect(fetch.mock.calls[0][0]).toBe('/auth/me');

        expect(fetch.mock.calls[1][0])
            .toBe('/statistics/user/user456');

        expect(localStorage.getItem('userId')).toBe('user456');

        expect(document.getElementById('correct-answers').textContent)
            .toBe('15');
    });



    it('should display an error if statistics cannot be loaded', async () => {
        fetch.mockResolvedValueOnce({
            ok: false,
            json: async () => ({
                error: 'Statistics unavailable'
            })
        });

        document.dispatchEvent(new Event('DOMContentLoaded'));

        await vi.waitFor(() => {
            expect(
                document.getElementById('stats-error').style.display
            ).toBe('block');
        });

        expect(document.getElementById('stats-error').textContent)
            .toBe("Statistics couldn't be loaded.");
    });

    it('should display an error if loading statistics fails due to a network error', async () => {
        fetch.mockRejectedValueOnce(new Error('Network error'));

        document.dispatchEvent(new Event('DOMContentLoaded'));

        await vi.waitFor(() => {
            expect(
                document.getElementById('stats-error').style.display
            ).toBe('block');
        });

        expect(document.getElementById('stats-error').textContent)
            .toBe("Statistics couldn't be loaded.");
    });

    it('should limit the progress bar to 100%', async () => {
        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                ...statsData,
                accuracy: 120
            })
        });

        document.dispatchEvent(new Event('DOMContentLoaded'));

        await vi.waitFor(() => {
            expect(
                document.getElementById('accuracy-rate').textContent
            ).toBe('120.0%');
        });

        expect(document.getElementById('accuracy-bar').style.width)
            .toBe('100%');
    });
});
