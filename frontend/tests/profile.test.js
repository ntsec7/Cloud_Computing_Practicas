// @vitest-environment jsdom

import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('User settings', () => {

    const userData = {
        user_id: 'user123',
        username: 'testuser',
        name: 'Test User',
        email: 'test@test.com',
        avatar_id: '1'
    };

    beforeEach(async () => {
        vi.resetModules();

        document.body.innerHTML = `
            <form id="settings-form">
                <input id="username" required>
                <input id="name" required>
                <input id="email" type="email" required>
                <input id="avatar" type="hidden" required>
                <input id="current-password" type="password">
                <input id="password" type="password">
                <input id="confirm-password" type="password">

                <div id="avatar-dropdown">
                    <div id="avatar-trigger"></div>
                    <div class="custom-option"
                         data-value="1"
                         data-img="avatar1.jpg"></div>
                    <div class="custom-option"
                         data-value="2"
                         data-img="avatar2.jpg"></div>
                </div>

                <img id="selected-avatar-img">
                <span id="selected-avatar-text"></span>

                <div id="error-message"></div>
                <div id="success-message"></div>

                <button type="submit">Save</button>
            </form>

            <button id="cancel-btn"></button>

            <button id="delete-account-btn"></button>

            <div id="delete-modal">
                <button id="modal-cancel-btn"></button>
                <button id="modal-confirm-btn"></button>
            </div>

            <button id="logout-btn"></button>
        `;

        localStorage.clear();
        localStorage.setItem('accessToken', 'access123');

        vi.stubGlobal('API_BASE_URL', {
            login: ''
        });

        vi.stubGlobal('alert', vi.fn());

        globalThis.fetch = vi.fn().mockResolvedValueOnce({
            ok: true,
            json: async () => userData
        });

        await import('../js/settings.js');

        // Esperar a que se carguen los datos iniciales
        await vi.waitFor(() => {
            expect(
                document.getElementById('username').value
            ).toBe('testuser');
        });
    });

    it('should load the user profile correctly', () => {

        expect(document.getElementById('username').value)
            .toBe('testuser');

        expect(document.getElementById('name').value)
            .toBe('Test User');

        expect(document.getElementById('email').value)
            .toBe('test@test.com');

        expect(document.getElementById('avatar').value)
            .toBe('1');

        expect(localStorage.getItem('userId')).toBe('user123');

        expect(fetch).toHaveBeenCalledWith('/auth/me', {
            method: 'GET',
            headers: {
                Authorization: 'Bearer access123'
            }
        });
    });

    it('should update the user profile successfully', async () => {

        document.getElementById('username').value = 'newusername';

        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                message: 'Profile updated'
            })
        });

        document.getElementById('settings-form').dispatchEvent(
            new Event('submit', {
                bubbles: true,
                cancelable: true
            })
        );

        await vi.waitFor(() => {
            expect(fetch).toHaveBeenCalledTimes(2);
        });

        const [url, options] = fetch.mock.calls[1];

        expect(url).toBe('/auth/me');
        expect(options.method).toBe('PATCH');

        expect(JSON.parse(options.body)).toEqual({
            username: 'newusername',
            name: 'Test User',
            email: 'test@test.com',
            avatar_id: '1'
        });
    });

    it('should change the password successfully', async () => {

        document.getElementById('current-password').value = 'OldPassword123';
        document.getElementById('password').value = 'NewPassword123';
        document.getElementById('confirm-password').value = 'NewPassword123';

        // Primera petición: actualización del perfil.
        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                message: 'Profile updated'
            })
        });

        // Segunda petición: cambio de contraseña.
        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                message: 'Password changed'
            })
        });

        document.getElementById('settings-form').dispatchEvent(
            new Event('submit', {
                bubbles: true,
                cancelable: true
            })
        );

        await vi.waitFor(() => {
            expect(fetch).toHaveBeenCalledTimes(3);
        });

        const [url, options] = fetch.mock.calls[2];

        expect(url).toBe('/auth/change-password');
        expect(options.method).toBe('POST');

        expect(JSON.parse(options.body)).toEqual({
            previous_password: 'OldPassword123',
            proposed_password: 'NewPassword123'
        });
    });

    it('should open and cancel the delete account modal', () => {

        const modal = document.getElementById('delete-modal');

        document.getElementById('delete-account-btn').click();

        expect(modal.style.display).toBe('flex');

        document.getElementById('modal-cancel-btn').click();

        expect(modal.style.display).toBe('none');
    });

    it('should preserve the session if account deletion fails', async () => {

        fetch.mockResolvedValueOnce({
            ok: false,
            json: async () => ({
                error: 'Could not delete the account'
            })
        });

        document.getElementById('modal-confirm-btn').click();

        await vi.waitFor(() => {
            expect(alert).toHaveBeenCalledWith(
                'Could not delete the account'
            );
        });

        expect(localStorage.getItem('accessToken')).toBe('access123');
    });

});