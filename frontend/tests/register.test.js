// @vitest-environment jsdom

import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('Register', () => {

    beforeEach(async () => {
        vi.resetModules();

        document.body.innerHTML = `
            <form id="register-form">
                <input id="username" required>
                <input id="name" required>
                <input id="email" type="email" required>
                <input id="password" type="password" required>
                <input id="confirm-password" type="password" required>
                <input id="avatar" type="hidden" required>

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

                <div id="error-message" style="display: none;"></div>
                <div id="success-message" style="display: none;"></div>

                <button type="submit">Register</button>
            </form>
        `;

        vi.stubGlobal('API_BASE_URL', {
            login: ''
        });

        globalThis.fetch = vi.fn();

        await import('../js/register.js');
    });

    function fillForm({
        username = 'testuser',
        name = 'Test User',
        email = 'test@test.com',
        password = 'Password123',
        confirmPassword = 'Password123',
        avatar = '1'
    } = {}) {
        document.getElementById('username').value = username;
        document.getElementById('name').value = name;
        document.getElementById('email').value = email;
        document.getElementById('password').value = password;
        document.getElementById('confirm-password').value = confirmPassword;
        document.getElementById('avatar').value = avatar;
    }

    function submitForm() {
        document.getElementById('register-form').dispatchEvent(
            new Event('submit', {
                bubbles: true,
                cancelable: true
            })
        );
    }

    it('should register a user successfully', async () => {

        fillForm();

        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                message: 'User registered successfully'
            })
        });

        submitForm();

        await vi.waitFor(() => {
            expect(
                document.getElementById('success-message').textContent
            ).toBe('New account created successfully!');
        });

        expect(fetch).toHaveBeenCalledTimes(1);

        const [url, options] = fetch.mock.calls[0];

        expect(url).toBe('/auth/register');
        expect(options.method).toBe('POST');

        expect(JSON.parse(options.body)).toEqual({
            username: 'testuser',
            name: 'Test User',
            email: 'test@test.com',
            password: 'Password123',
            avatar_id: '1'
        });
    });

    it('should reject a password shorter than 8 characters', async () => {

        fillForm({
            password: '1234567',
            confirmPassword: '1234567'
        });

        submitForm();

        expect(
            document.getElementById('error-message').textContent
        ).toBe('Password must have at least 8 characters.');

        expect(fetch).not.toHaveBeenCalled();
    });

    it('should reject passwords that do not match', async () => {

        fillForm({
            password: 'Password123',
            confirmPassword: 'Different123'
        });

        submitForm();

        expect(
            document.getElementById('error-message').textContent
        ).toBe("The passwords don't match");

        expect(fetch).not.toHaveBeenCalled();
    });

    it('should reject registration without an avatar', async () => {

        fillForm({
            avatar: ''
        });

        submitForm();

        expect(
            document.getElementById('error-message').textContent
        ).toBe('Please choose a profile image.');

        expect(fetch).not.toHaveBeenCalled();
    });

    it('should show an error when the server rejects registration', async () => {

        fillForm();

        fetch.mockResolvedValueOnce({
            ok: false,
            json: async () => ({
                error: 'Email already registered'
            })
        });

        submitForm();

        await vi.waitFor(() => {
            expect(
                document.getElementById('error-message').textContent
            ).toBe('Email already registered');
        });
    });

    it('should handle a server connection error', async () => {

        fillForm();

        fetch.mockRejectedValueOnce(
            new Error('Network error')
        );

        submitForm();

        await vi.waitFor(() => {
            expect(
                document.getElementById('error-message').textContent
            ).toBe('Network error');
        });
    });

    it('should select an avatar from the dropdown', () => {

        const trigger = document.getElementById('avatar-trigger');
        const dropdown = document.getElementById('avatar-dropdown');
        const option = document.querySelector('.custom-option');

        trigger.click();

        expect(dropdown.classList.contains('open')).toBe(true);

        option.click();

        expect(document.getElementById('avatar').value).toBe('1');
        expect(document.getElementById('selected-avatar-img').src)
            .toContain('avatar1.jpg');

        expect(option.classList.contains('selected')).toBe(true);
        expect(dropdown.classList.contains('open')).toBe(false);
    });

});