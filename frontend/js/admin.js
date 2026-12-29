const AVATAR_MAP = {
  1: '../assets/avatars/SwimmingPig.jpg',
  2: '../assets/avatars/WeirdSpongebob.jpg',
  3: '../assets/avatars/SwagMonkey.jpg',
  4: '../assets/avatars/WildBarbie.jpg',
  5: '../assets/avatars/OldCow.jpg',
  6: '../assets/avatars/SlayShrek.jpg'
};

function renderUsers(users) {
  const list = document.getElementById('users-list');
  list.innerHTML = '';

  users.forEach(user => {
    const avatarSrc = AVATAR_MAP[user.avatar_id] || '../assets/avatars/SwimmingPig.jpg';

    const row = document.createElement('article');
    row.className = 'user-row';

    row.innerHTML = `
      <div class="user-main-info">
        <img src="${avatarSrc}" alt="${user.name}" class="user-avatar">
        <div class="user-text">
          <strong class="user-fullname">${user.name}</strong>
          <span class="user-username">${user.username}</span>
        </div>
      </div>

      <div class="user-actions">
        <button type="button" class="icon-action-btn edit-btn" title="Edit user" aria-label="Edit ${user.username}">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 20h9"></path>
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
          </svg>
        </button>

        <button type="button" class="icon-action-btn stats-btn" title="View stats" aria-label="Stats for ${user.username}">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="20" x2="18" y2="10"></line>
            <line x1="12" y1="20" x2="12" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="14"></line>
          </svg>
        </button>
      </div>
    `;

    row.querySelector('.edit-btn').addEventListener('click', () => {
      window.location.href = `admin_edit_user.html?user_id=${encodeURIComponent(user.user_id)}`;
    });

    row.querySelector('.stats-btn').addEventListener('click', () => {
      window.location.href = `admin_user_stats.html?username=${encodeURIComponent(user.username)}&user_id=${encodeURIComponent(user.user_id)}`;
    });

    list.appendChild(row);
  });
}

async function loadUsers() {

  const token = localStorage.getItem('accessToken');

  const errorBadge = document.getElementById('admin-error');
  errorBadge.style.display = 'none';

  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  try {
    
    const response = await fetch(`${API_BASE_URL.login}/admin/users`, {
      method: 'GET',
      headers: {
          'Authorization': `Bearer ${token}`
      }
    });

    const users= await response.json();

    if (!response.ok) {
      throw new Error(users.error || 'Error loading users');
    }

    renderUsers(users);

  } catch (error) {

    errorBadge.textContent = 'No se pudo cargar la lista de usuarios.';
    errorBadge.style.display = 'block';

  }
}

document.addEventListener('DOMContentLoaded', loadUsers);