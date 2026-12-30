
 // @vitest-environment jsdom

import {
    describe,
    it,
    expect,
    beforeEach,
    afterEach,
    vi
} from 'vitest';

describe('Admin users screen', () => {

    let registeredListeners = [];

    const originalAddEventListener =
        document.addEventListener.bind(document);

    const users = [
        {
            user_id: 'user123',
            name: 'Test User',
            username: 'testuser',
            avatar_id: 1
        },
        {
            user_id: 'user456',
            name: 'Another User',
            username: 'anotheruser',
            avatar_id: 2
        }
    ];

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

        document.body.innerHTML = `
            <section id="users-list"></section>
            <div id="admin-error" style="display: none;"></div>
        `;

        localStorage.clear();
        localStorage.setItem('accessToken', 'admin-token');

        vi.stubGlobal('API_BASE_URL', {
            login: ''
        });
    });

    afterEach(() => {
        registeredListeners.forEach(listener => {
            document.removeEventListener('DOMContentLoaded', listener);
        });

        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    async function initializePage(fetchMock) {
        vi.stubGlobal('fetch', fetchMock);

        await import('../js/admin.js');

        document.dispatchEvent(new Event('DOMContentLoaded'));

        await vi.waitFor(() => {
            expect(fetch).toHaveBeenCalled();
        });
    }

    it('should request the list of users from the backend', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => users
        });

        await initializePage(fetchMock);

        expect(fetch).toHaveBeenCalledWith('/admin/users', {
            method: 'GET',
            headers: {
                Authorization: 'Bearer admin-token'
            }
        });
    });

    it('should display the users returned by the backend', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => users
        });

        await initializePage(fetchMock);

        await vi.waitFor(() => {
            expect(
                document.querySelectorAll('.user-row').length
            ).toBe(2);
        });

        const rows = document.querySelectorAll('.user-row');

        expect(rows[0].querySelector('.user-fullname').textContent)
            .toBe('Test User');

        expect(rows[0].querySelector('.user-username').textContent)
            .toBe('testuser');

        expect(rows[1].querySelector('.user-fullname').textContent)
            .toBe('Another User');

        expect(rows[1].querySelector('.user-username').textContent)
            .toBe('anotheruser');
    });

    it('should display the correct avatars', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => users
        });

        await initializePage(fetchMock);

        await vi.waitFor(() => {
            expect(
                document.querySelectorAll('.user-avatar').length
            ).toBe(2);
        });

        const avatars = document.querySelectorAll('.user-avatar');

        expect(avatars[0].getAttribute('src'))
            .toBe('../assets/avatars/SwimmingPig.jpg');

        expect(avatars[1].getAttribute('src'))
            .toBe('../assets/avatars/WeirdSpongebob.jpg');
    });

    it('should use the default avatar if the avatar id is unknown', async () => {
        const usersWithUnknownAvatar = [
            {
                user_id: 'user789',
                name: 'Unknown Avatar',
                username: 'unknown',
                avatar_id: 99
            }
        ];

        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => usersWithUnknownAvatar
        });

        await initializePage(fetchMock);

        await vi.waitFor(() => {
            expect(
                document.querySelector('.user-avatar')
            ).not.toBeNull();
        });

        expect(document.querySelector('.user-avatar').getAttribute('src'))
            .toBe('../assets/avatars/SwimmingPig.jpg');
    });

    it('should display an error if the backend rejects the request', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: false,
            json: async () => ({
                error: 'Unauthorized'
            })
        });

        await initializePage(fetchMock);

        await vi.waitFor(() => {
            const error = document.getElementById('admin-error');

            expect(error.style.display).toBe('block');
            expect(error.textContent)
                .toBe('No se pudo cargar la lista de usuarios.');
        });
    });

    it('should display an error if the network request fails', async () => {
        const fetchMock = vi.fn().mockRejectedValue(
            new Error('Network error')
        );

        await initializePage(fetchMock);

        await vi.waitFor(() => {
            const error = document.getElementById('admin-error');

            expect(error.style.display).toBe('block');
            expect(error.textContent)
                .toBe('No se pudo cargar la lista de usuarios.');
        });
    });

    it('should display edit and statistics buttons for each user', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => users
        });

        await initializePage(fetchMock);

        await vi.waitFor(() => {
            expect(document.querySelectorAll('.edit-btn').length).toBe(2);
            expect(document.querySelectorAll('.stats-btn').length).toBe(2);
        });

        expect(
            document.querySelector('.edit-btn').getAttribute('aria-label')
        ).toBe('Edit testuser');

        expect(
            document.querySelector('.stats-btn').getAttribute('aria-label')
        ).toBe('Stats for testuser');
    });

});
