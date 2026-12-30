// @vitest-environment jsdom

import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('Login', () => {

    beforeEach(async () => {
        vi.resetModules();

        // Simular el HTML del login
        document.body.innerHTML = `
            <form id="login-form">
                <input id="email" type="text">
                <input id="password" type="password">
                <div id="error-message" style="display: none;"></div>
                <button type="submit">Login</button>
            </form>
        `;

        // Simular la configuración de las API
        vi.stubGlobal('API_BASE_URL', {
            login: ''
        });

        localStorage.clear();

        // Cargar el JavaScript del login después de preparar el HTML
        await import('../js/login.js');
    });

    it('should log in a normal user successfully', async () => {

        globalThis.fetch = vi.fn()
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    tokens: {
                        access_token: 'access123',
                        id_token: 'id123',
                        refresh_token: 'refresh123'
                    }
                })
            })
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    role: 'user'
                })
            });

        document.getElementById('email').value = 'user@test.com';
        document.getElementById('password').value = 'Password123';

        document.getElementById('login-form').dispatchEvent(
            new Event('submit', {
                bubbles: true,
                cancelable: true
            })
        );

        await vi.waitFor(() => {
            expect(localStorage.getItem('accessToken')).toBe('access123');
        });

        expect(localStorage.getItem('idToken')).toBe('id123');
        expect(localStorage.getItem('refreshToken')).toBe('refresh123');
        expect(localStorage.getItem('currentUser')).toBe('user@test.com');

        expect(fetch).toHaveBeenCalledTimes(2);
        expect(fetch.mock.calls[0][0]).toBe('/auth/login');
        expect(fetch.mock.calls[1][0]).toBe('/auth/me');
    });

    it('should show an error when credentials are incorrect', async () => {

        globalThis.fetch = vi.fn().mockResolvedValueOnce({
            ok: false,
            status: 401,
            json: async () => ({
                error: 'Unauthorized'
            })
        });

        document.getElementById('email').value = 'user@test.com';
        document.getElementById('password').value = 'wrongpassword';

        document.getElementById('login-form').dispatchEvent(
            new Event('submit', {
                bubbles: true,
                cancelable: true
            })
        );

        await vi.waitFor(() => {
            expect(
                document.getElementById('error-message').textContent
            ).toBe('Incorrect email or password.');
        });

        expect(localStorage.getItem('accessToken')).toBeNull();
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('should handle a server connection error', async () => {

        globalThis.fetch = vi.fn().mockRejectedValueOnce(
            new Error('Network error')
        );

        document.getElementById('email').value = 'user@test.com';
        document.getElementById('password').value = 'Password123';

        document.getElementById('login-form').dispatchEvent(
            new Event('submit', {
                bubbles: true,
                cancelable: true
            })
        );

        await vi.waitFor(() => {
            expect(
                document.getElementById('error-message').textContent
            ).toBe('Network error');
        });

        expect(localStorage.getItem('accessToken')).toBeNull();
    });

});