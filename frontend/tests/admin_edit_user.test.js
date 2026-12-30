
// @vitest-environment jsdom

import {
    describe,
    it,
    expect,
    beforeEach,
    afterEach,
    vi
} from 'vitest';

describe('Admin edit user screen', () => {

    let registeredListeners = [];

    const originalAddEventListener =
        document.addEventListener.bind(document);

    const user = {
        username: 'testuser',
        name: 'Test User',
        email: 'test@example.com',
        avatar_id: 1,
        role: 'client'
    };

    function createDOM() {
        document.body.innerHTML = `
            <div id="avatar-dropdown">
                <button type="button" id="avatar-trigger"></button>
                <div class="custom-option selected"
                     data-value="1"
                     data-img="../assets/avatars/SwimmingPig.jpg"></div>
                <div class="custom-option"
                     data-value="2"
                     data-img="../assets/avatars/WeirdSpongebob.jpg"></div>
            </div>

            <input id="avatar" value="">
            <img id="selected-avatar-img">
            <span id="selected-avatar-text"></span>

            <div id="error-message"></div>
            <div id="success-message"></div>
            <div id="editing-subtitle"></div>

            <form id="edit-user-form">
                <input id="username" required value="testuser">
                <input id="name" required value="Test User">
                <input id="email" type="email" required value="test@example.com">
                <select id="role">
                    <option value="client">Client</option>
                    <option value="admin">Admin</option>
                </select>
                <input id="password" type="password">
                <input id="confirm-password" type="password">
            </form>

            <button id="cancel-btn"></button>
            <button id="delete-account-btn"></button>

            <div id="delete-modal">
                <button id="modal-cancel-btn"></button>
                <button id="modal-confirm-btn"></button>
            </div>
        `;
    }

    async function initializePage(fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => user
    })) {
        vi.stubGlobal('fetch', fetchMock);

        await import('../js/admin_edit_user.js');

        document.dispatchEvent(new Event('DOMContentLoaded'));

        await vi.waitFor(() => {
            expect(fetch).toHaveBeenCalled();
        });

        return fetchMock;
    }

    function submitForm() {
        document.getElementById('edit-user-form').dispatchEvent(
            new Event('submit', {
                bubbles: true,
                cancelable: true
            })
        );
    }

    beforeEach(() => {
        vi.resetModules();

        registeredListeners = [];

        vi.spyOn(document, 'addEventListener')
            .mockImplementation((type, listener, options) => {
                if (type === 'DOMContentLoaded') {
                    registeredListeners.push(listener);
                }

                return originalAddEventListener(type, listener, options);
            });

        createDOM();

        localStorage.clear();
        localStorage.setItem('accessToken', 'admin-token');

        window.history.replaceState({}, '', '/html/admin_edit_user.html?user_id=user123');

        vi.stubGlobal('API_BASE_URL', {
            login: ''
        });

        vi.stubGlobal('alert', vi.fn());
    });

    afterEach(() => {
        registeredListeners.forEach(listener => {
            document.removeEventListener('DOMContentLoaded', listener);
        });

        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('should load the selected user data', async () => {
        const fetchMock = await initializePage();

        expect(fetchMock).toHaveBeenCalledWith(
            '/admin/users/user123',
            {
                method: 'GET',
                headers: {
                    Authorization: 'Bearer admin-token'
                }
            }
        );

        expect(document.getElementById('username').value)
            .toBe('testuser');

        expect(document.getElementById('name').value)
            .toBe('Test User');

        expect(document.getElementById('email').value)
            .toBe('test@example.com');

        expect(document.getElementById('role').value)
            .toBe('client');

        expect(document.getElementById('avatar').value)
            .toBe('1');

        expect(document.getElementById('editing-subtitle').textContent)
            .toBe('Editing testuser');
    });

    it('should display an error if loading the user fails', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: false,
            json: async () => ({
                error: 'User not found'
            })
        });

        await initializePage(fetchMock);

        await vi.waitFor(() => {
            expect(document.getElementById('error-message').textContent)
                .toBe('User not found');
        });

        expect(document.getElementById('error-message').style.display)
            .toBe('block');
    });

    it('should display an error if no user id is provided', async () => {
        window.history.replaceState(
            {},
            '',
            '/html/admin_edit_user.html'
        );

        const fetchMock = vi.fn();

        await import('../js/admin_edit_user.js');

        document.dispatchEvent(new Event('DOMContentLoaded'));

        expect(document.getElementById('error-message').textContent)
            .toBe('User ID not provided.');

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('should change the selected avatar', async () => {
        await initializePage();

        const avatarOption = document.querySelector(
            '.custom-option[data-value="2"]'
        );

        avatarOption.click();

        expect(document.getElementById('avatar').value).toBe('2');

        expect(
            document.getElementById('selected-avatar-img').getAttribute('src')
        ).toBe('../assets/avatars/WeirdSpongebob.jpg');

        expect(avatarOption.classList.contains('selected')).toBe(true);
    });

    it('should update only the modified profile fields', async () => {
        const fetchMock = await initializePage();

        fetchMock.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                message: 'User updated'
            })
        });

        document.getElementById('name').value = 'Updated Name';

        submitForm();

        await vi.waitFor(() => {
            expect(fetchMock).toHaveBeenCalledTimes(2);
        });

        expect(fetchMock.mock.calls[1][0])
            .toBe('/admin/users/user123');

        expect(fetchMock.mock.calls[1][1].method)
            .toBe('PATCH');

        expect(JSON.parse(fetchMock.mock.calls[1][1].body))
            .toEqual({
                name: 'Updated Name'
            });

        await vi.waitFor(() => {
            expect(document.getElementById('success-message').style.display)
                .toBe('block');
        });
    });

    it('should not send a PATCH request if no fields have changed', async () => {
        const fetchMock = await initializePage();

        submitForm();

        await vi.waitFor(() => {
            expect(document.getElementById('success-message').style.display)
                .toBe('block');
        });

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('should reject passwords that do not match', async () => {
        const fetchMock = await initializePage();

        document.getElementById('password').value = 'password123';
        document.getElementById('confirm-password').value = 'different123';

        submitForm();

        expect(document.getElementById('error-message').textContent)
            .toBe('Las contraseñas no coinciden.');

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('should reject passwords shorter than 8 characters', async () => {
        const fetchMock = await initializePage();

        document.getElementById('password').value = '1234567';
        document.getElementById('confirm-password').value = '1234567';

        submitForm();

        expect(document.getElementById('error-message').textContent)
            .toBe('La contraseña debe tener al menos 8 caracteres.');

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('should update the password when a new password is provided', async () => {
        const fetchMock = await initializePage();

        fetchMock
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    message: 'Password updated'
                })
            });

        document.getElementById('password').value = 'newpassword123';
        document.getElementById('confirm-password').value = 'newpassword123';

        submitForm();

        await vi.waitFor(() => {
            expect(fetchMock).toHaveBeenCalledTimes(2);
        });

        expect(fetchMock.mock.calls[1][0])
            .toBe('/admin/users/user123/password');

        expect(fetchMock.mock.calls[1][1].method)
            .toBe('PATCH');

        expect(JSON.parse(fetchMock.mock.calls[1][1].body))
            .toEqual({
                new_password: 'newpassword123'
            });

        await vi.waitFor(() => {
            expect(document.getElementById('password').value).toBe('');
        });
    });

    it('should display an error if updating the profile fails', async () => {
        const fetchMock = await initializePage();

        fetchMock.mockResolvedValueOnce({
            ok: false,
            json: async () => ({
                error: 'Update rejected'
            })
        });

        document.getElementById('name').value = 'Updated Name';

        submitForm();

        await vi.waitFor(() => {
            expect(document.getElementById('error-message').textContent)
                .toBe('Update rejected');
        });

        expect(document.getElementById('success-message').style.display)
            .not.toBe('block');
    });

    it('should open and close the delete modal', async () => {
        await initializePage();

        const modal = document.getElementById('delete-modal');

        document.getElementById('delete-account-btn').click();

        expect(modal.style.display).toBe('flex');

        document.getElementById('modal-cancel-btn').click();

        expect(modal.style.display).toBe('none');
    });

    it('should delete the user successfully', async () => {
        const fetchMock = await initializePage();

        fetchMock.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                message: 'User deleted'
            })
        });

        const button = document.getElementById('modal-confirm-btn');

        button.click();

        await vi.waitFor(() => {
            expect(fetchMock).toHaveBeenCalledTimes(2);
        });

        expect(fetchMock.mock.calls[1][0])
            .toBe('/admin/users/user123');

        expect(fetchMock.mock.calls[1][1].method)
            .toBe('DELETE');
    });

    it('should display an alert if deleting the user fails', async () => {
        const fetchMock = await initializePage();

        fetchMock.mockResolvedValueOnce({
            ok: false,
            json: async () => ({
                error: 'Could not delete user'
            })
        });

        document.getElementById('modal-confirm-btn').click();

        await vi.waitFor(() => {
            expect(alert).toHaveBeenCalledWith('Could not delete user');
        });
    });

});
