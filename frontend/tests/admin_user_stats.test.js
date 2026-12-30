
// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';

const html = fs.readFileSync(
    path.resolve(__dirname, '../html/admin_user_stats.html'),
    'utf-8'
);

const script = fs.readFileSync(
    path.resolve(__dirname, '../js/admin_user_stats.js'),
    'utf-8'
);

function loadPage() {
    document.documentElement.innerHTML = html;

    window.eval(script);

    document.dispatchEvent(new Event('DOMContentLoaded'));
}

function jsonResponse(data, ok = true) {
    return {
        ok,
        json: async () => data
    };
}

describe('Admin User Statistics', () => {

    beforeEach(() => {
        document.documentElement.innerHTML = html;

        localStorage.clear();

        window.history.replaceState(
            {},
            '',
            '/admin_user_stats.html?username=testuser&user_id=10'
        );

        vi.stubGlobal('API_BASE_URL', {
            statistics: ''
        });

        vi.stubGlobal('fetch', vi.fn());

        localStorage.setItem('accessToken', 'admin-token');
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('should load and display user statistics', async () => {
        fetch.mockResolvedValue(jsonResponse({
            correct_answers: 8,
            incorrect_answers: 2,
            total_questions: 10,
            accuracy: 80,
            average_response_time: 3.5
        }));

        loadPage();

        await vi.waitFor(() => {
            expect(document.getElementById('correct-answers').textContent).toBe('8');
        });

        expect(document.getElementById('incorrect-answers').textContent).toBe('2');
        expect(document.getElementById('total-answers').textContent).toBe('10');
        expect(document.getElementById('accuracy-rate').textContent).toBe('80.0%');
        expect(document.getElementById('avg-time').textContent).toBe('3.5s');

        expect(fetch).toHaveBeenCalledWith(
            '/statistics/user/10',
            expect.objectContaining({
                method: 'GET',
                headers: {
                    Authorization: 'Bearer admin-token'
                }
            })
        );
    });

    it('should display the target username in the title', async () => {
        fetch.mockResolvedValue(jsonResponse({
            correct_answers: 5,
            incorrect_answers: 5,
            total_questions: 10,
            accuracy: 50,
            average_response_time: 4
        }));

        loadPage();

        await vi.waitFor(() => {
            expect(document.getElementById('stats-title').textContent)
                .toBe('Stats for testuser');
        });
    });

    it('should redirect to login if there is no token', () => {
        localStorage.removeItem('accessToken');

        const locationSpy = vi.spyOn(window, 'location', 'get');

        loadPage();

        expect(fetch).not.toHaveBeenCalled();
    });

    it('should display an error if the backend returns an error', async () => {
        fetch.mockResolvedValue(jsonResponse({
            error: 'User not found'
        }, false));

        loadPage();

        await vi.waitFor(() => {
            expect(document.getElementById('stats-error').style.display)
                .toBe('block');
        });

        expect(document.getElementById('stats-error').textContent)
            .toBe("User statistics couldn'b be loaded");
    });

    it('should display an error if the request fails', async () => {
        fetch.mockRejectedValue(new Error('Network error'));

        loadPage();

        await vi.waitFor(() => {
            expect(document.getElementById('stats-error').style.display)
                .toBe('block');
        });
    });

    it('should hide the error message when loading starts', async () => {
        document.getElementById('stats-error').style.display = 'block';

        fetch.mockResolvedValue(jsonResponse({
            correct_answers: 1,
            incorrect_answers: 1,
            total_questions: 2,
            accuracy: 50,
            average_response_time: 2
        }));

        loadPage();

        await vi.waitFor(() => {
            expect(document.getElementById('correct-answers').textContent).toBe('1');
        });

        expect(document.getElementById('stats-error').style.display).toBe('none');
    });

    it('should limit the accuracy bar to 100%', async () => {
        fetch.mockResolvedValue(jsonResponse({
            correct_answers: 12,
            incorrect_answers: 0,
            total_questions: 12,
            accuracy: 120,
            average_response_time: 2
        }));

        loadPage();

        await vi.waitFor(() => {
            expect(document.getElementById('accuracy-rate').textContent)
                .toBe('120.0%');
        });

        expect(document.getElementById('accuracy-bar').style.width).toBe('100%');
    });

});
