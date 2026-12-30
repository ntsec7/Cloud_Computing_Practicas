// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const userData = {
    username: 'admin123',
    name: 'Administrator',
    email: 'admin@example.com',
    avatar_id: 1,
    role: 'admin'
};

function jsonResponse(data, ok = true) {
    return {
        ok,
        json: async () => data
    };
}

function createDOM() {
    document.body.innerHTML = `
        <div id="avatar-dropdown">
            <div id="avatar-trigger"></div>
            <div class="custom-option" data-value="1" data-img="avatar1.jpg"></div>
            <div class="custom-option" data-value="2" data-img="avatar2.jpg"></div>
            <div class="custom-option" data-value="3" data-img="avatar3.jpg"></div>
            <div class="custom-option" data-value="4" data-img="avatar4.jpg"></div>
            <div class="custom-option" data-value="5" data-img="avatar5.jpg"></div>
            <div class="custom-option" data-value="6" data-img="avatar6.jpg"></div>
        </div>

        <input type="hidden" id="avatar">

        <img id="selected-avatar-img">
        <span id="selected-avatar-text"></span>

        <form id="admin-settings-form">
            <input id="username" required>
            <input id="name" required>
            <input id="email" type="email" required>
            <select id="role" required>
                <option value="client">Client</option>
                <option value="admin">Admin</option>
            </select>

            <input id="current-password" type="password">
            <input id="password" type="password">
            <input id="confirm-password" type="password">

            <button type="submit">Save</button>
        </form>

        <div id="error-message" style="display:none"></div>
        <div id="success-message" style="display:none"></div>

        <button id="cancel-btn"></button>
        <button id="delete-account-btn"></button>

        <div id="delete-modal" style="display:none">
            <div id="modal-content"></div>
            <button id="modal-cancel-btn"></button>
            <button id="modal-confirm-btn"></button>
        </div>

        <button id="logout-btn"></button>
    `;
}

async function initializePage(fetchMock) {
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('API_BASE_URL', {
        login: ''
    });

    await import('../js/admin_settings.js');

    await vi.waitFor(() => {
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    await vi.waitFor(() => {
        expect(document.getElementById('username').value).toBe(userData.username);
    });
}

function submitForm() {
    document.getElementById('admin-settings-form').dispatchEvent(
        new Event('submit', {
            bubbles: true,
            cancelable: true
        })
    );
}

describe('Admin Settings', () => {

    beforeEach(() => {
        vi.resetModules();
        createDOM();

        localStorage.clear();
        localStorage.setItem('accessToken', 'fake-access-token');

        vi.stubGlobal('alert', vi.fn());
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('should load the administrator data', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            jsonResponse(userData)
        );

        await initializePage(fetchMock);

        expect(fetchMock).toHaveBeenCalledWith(
            '/auth/me',
            expect.objectContaining({
                method: 'GET'
            })
        );

        expect(document.getElementById('username').value).toBe('admin123');
        expect(document.getElementById('name').value).toBe('Administrator');
        expect(document.getElementById('email').value).toBe('admin@example.com');
        expect(document.getElementById('role').value).toBe('admin');
        expect(document.getElementById('avatar').value).toBe('1');
    });

    it('should show an alert if loading the administrator data fails', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            jsonResponse({ error: 'Server error' }, false)
        );

        await import('../js/admin_settings.js').catch(() => {});

        vi.stubGlobal('fetch', fetchMock);

        // Volver a inicializar con el mock preparado
        vi.resetModules();

        await import('../js/admin_settings.js');

        await vi.waitFor(() => {
            expect(alert).toHaveBeenCalled();
        });

        expect(localStorage.getItem('accessToken')).toBe('fake-access-token');
    });

    it('should select a different avatar', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            jsonResponse(userData)
        );

        await initializePage(fetchMock);

        document.querySelector('.custom-option[data-value="2"]').click();

        expect(document.getElementById('avatar').value).toBe('2');
        expect(
            document.querySelector('.custom-option[data-value="2"]').classList.contains('selected')
        ).toBe(true);

        expect(document.getElementById('selected-avatar-img').src).toContain('avatar2.jpg');
    });

    it('should update only the modified profile fields', async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(jsonResponse(userData))
            .mockResolvedValueOnce(jsonResponse({ message: 'Updated' }));

        await initializePage(fetchMock);

        document.getElementById('name').value = 'New Administrator';

        submitForm();

        await vi.waitFor(() => {
            expect(fetchMock).toHaveBeenCalledTimes(2);
        });

        expect(fetchMock).toHaveBeenLastCalledWith(
            '/auth/me',
            expect.objectContaining({
                method: 'PATCH',
                body: JSON.stringify({
                    name: 'New Administrator'
                })
            })
        );

        await vi.waitFor(() => {
            expect(document.getElementById('success-message').style.display).toBe('block');
        });
    });

    it('should not send a PATCH request if no profile fields have changed', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            jsonResponse(userData)
        );

        await initializePage(fetchMock);

        submitForm();

        await vi.waitFor(() => {
            expect(document.getElementById('success-message').style.display).toBe('block');
        });

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('should show an error if the current password is missing', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            jsonResponse(userData)
        );

        await initializePage(fetchMock);

        document.getElementById('password').value = 'NewPassword123';
        document.getElementById('confirm-password').value = 'NewPassword123';

        submitForm();

        expect(document.getElementById('error-message').textContent)
            .toBe('Enter your current password');

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('should show an error if the new passwords do not match', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            jsonResponse(userData)
        );

        await initializePage(fetchMock);

        document.getElementById('current-password').value = 'OldPassword123';
        document.getElementById('password').value = 'NewPassword123';
        document.getElementById('confirm-password').value = 'DifferentPassword123';

        submitForm();

        expect(document.getElementById('error-message').textContent)
            .toBe("Passwords don't match");

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('should reject a password shorter than 8 characters', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            jsonResponse(userData)
        );

        await initializePage(fetchMock);

        document.getElementById('current-password').value = 'OldPassword123';
        document.getElementById('password').value = 'Short1';
        document.getElementById('confirm-password').value = 'Short1';

        submitForm();

        expect(document.getElementById('error-message').textContent)
            .toBe('Password must be at least 8 characters long');

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('should update the password using the current password', async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(jsonResponse(userData))
            .mockResolvedValueOnce(jsonResponse({ message: 'Password changed' }));

        await initializePage(fetchMock);

        document.getElementById('current-password').value = 'OldPassword123';
        document.getElementById('password').value = 'NewPassword123';
        document.getElementById('confirm-password').value = 'NewPassword123';

        submitForm();

        await vi.waitFor(() => {
            expect(fetchMock).toHaveBeenCalledTimes(2);
        });

        expect(fetchMock).toHaveBeenLastCalledWith(
            '/auth/change-password',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify({
                    previous_password: 'OldPassword123',
                    proposed_password: 'NewPassword123'
                })
            })
        );

        await vi.waitFor(() => {
            expect(document.getElementById('password').value).toBe('');
            expect(document.getElementById('confirm-password').value).toBe('');
        });
    });

    it('should show an error if updating the profile fails', async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(jsonResponse(userData))
            .mockResolvedValueOnce(
                jsonResponse({ error: 'Update failed' }, false)
            );

        await initializePage(fetchMock);

        document.getElementById('name').value = 'New Name';

        submitForm();

        await vi.waitFor(() => {
            expect(document.getElementById('error-message').textContent)
                .toBe('Update failed');
        });

        expect(document.getElementById('success-message').style.display)
            .not.toBe('block');
    });

    it('should open and close the delete confirmation modal', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            jsonResponse(userData)
        );

        await initializePage(fetchMock);

        const modal = document.getElementById('delete-modal');

        document.getElementById('delete-account-btn').click();

        expect(modal.style.display).toBe('flex');

        document.getElementById('modal-cancel-btn').click();

        expect(modal.style.display).toBe('none');
    });

    it('should delete the account and clear the session', async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(jsonResponse(userData))
            .mockResolvedValueOnce(jsonResponse({ message: 'Deleted' }));

        await initializePage(fetchMock);

        document.getElementById('modal-confirm-btn').click();

        await vi.waitFor(() => {
            expect(alert).toHaveBeenCalledWith(
                'Your account has been deleted successfully.'
            );
        });

        expect(fetchMock).toHaveBeenLastCalledWith(
            '/auth/account',
            expect.objectContaining({
                method: 'DELETE'
            })
        );

        expect(localStorage.getItem('accessToken')).toBeNull();
        expect(alert).toHaveBeenCalledWith(
            'Your account has been deleted successfully.'
        );
    });

    it('should preserve the session if account deletion fails', async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(jsonResponse(userData))
            .mockResolvedValueOnce(
                jsonResponse({ error: 'Deletion failed' }, false)
            );

        await initializePage(fetchMock);

        document.getElementById('modal-confirm-btn').click();

        await vi.waitFor(() => {
            expect(alert).toHaveBeenCalledWith('Deletion failed');
        });

        expect(localStorage.getItem('accessToken')).toBe('fake-access-token');
    });

});
