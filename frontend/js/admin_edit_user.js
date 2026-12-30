// Obtener el username desde la URL (?username=...)
const params = new URLSearchParams(window.location.search);
const targetUserId = params.get('user_id');

const token = localStorage.getItem('accessToken');

let originalUserData = {};

// ==========================================
// DESPLEGABLE DE AVATARES
// ==========================================
const dropdown = document.getElementById('avatar-dropdown');
const trigger = document.getElementById('avatar-trigger');
const options = document.querySelectorAll('.custom-option');
const hiddenInput = document.getElementById('avatar');
const selectedImg = document.getElementById('selected-avatar-img');
const selectedText = document.getElementById('selected-avatar-text');
const errorBadge = document.getElementById('error-message');

function selectAvatar(avatarId) {
  const option = document.querySelector(`.custom-option[data-value="${avatarId}"]`);
  if (!option) return;

  options.forEach(opt => opt.classList.remove('selected'));
  option.classList.add('selected');

  hiddenInput.value = option.getAttribute('data-value');
  selectedImg.src = option.getAttribute('data-img');
  selectedImg.style.display = 'block';
  selectedText.style.display = 'none';
}

trigger.addEventListener('click', () => {
  dropdown.classList.toggle('open');
});

options.forEach(option => {
  option.addEventListener('click', () => {
    selectAvatar(option.getAttribute('data-value'));
    dropdown.classList.remove('open');
  });
});

document.addEventListener('click', (e) => {
  if (!dropdown.contains(e.target)) {
    dropdown.classList.remove('open');
  }
});

// ==========================================
// CARGAR DATOS DEL USUARIO
// ==========================================
async function loadUserData() {

  if (!token) {
    window.location.href = 'login.html';
    return;
  }
  
  if (!targetUserId) {
    errorBadge.textContent = 'User ID not provided.';
    errorBadge.style.display = 'block';
    return;
  }

  try{

    const response = await fetch(`${API_BASE_URL.login}/admin/users/${targetUserId}`, {
      method: 'GET',
      headers: {
          'Authorization': `Bearer ${token}`
      }
    });

    const data= await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Could not load user data.');
    }

    const user = {
      user_id: targetUserId,
      username: data.username,
      avatar_id: data.avatar_id,
      name: data.name,
      email: data.email,
      role: data.role
    };

    originalUserData=user;

    document.getElementById('editing-subtitle').textContent = `Editing ${user.username}`;

    document.getElementById('username').value = user.username;
    document.getElementById('name').value = user.name;
    document.getElementById('email').value = user.email;
    document.getElementById('role').value = user.role;
    selectAvatar(user.avatar_id);
  
  } catch(error){
    console.error('Error loading user:', error);
    errorBadge.textContent = error.message || 'Could not load user data.';
    errorBadge.style.display = 'block';
  }
  

}

// ==========================================
// GUARDAR Y CANCELAR
// ==========================================
document.getElementById('edit-user-form').addEventListener('submit', async (e) => {

  e.preventDefault();

  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  const form = e.target;
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const username = document.getElementById('username').value.trim();
  const avatarId = document.getElementById('avatar').value;
  const name = document.getElementById('name').value.trim();
  const email= document.getElementById('email').value.trim();
  const role = document.getElementById('role').value;
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirm-password').value;

  const errorBadge = document.getElementById('error-message');
  const successBadge = document.getElementById('success-message');

  errorBadge.style.display = 'none';
  successBadge.style.display = 'none';

  // Comprobar qué campos han cambiado
  const changedData = {};

  if (username !== originalUserData.username) {
      changedData.username = username;
  }

  if (name !== originalUserData.name) {
      changedData.name = name;
  }

  if(email!= originalUserData.email){
    changedData.email=email;
  }

if (Number(avatarId) !== Number(originalUserData.avatar_id)) {
    changedData.avatar_id = Number(avatarId);
}

  if(role != originalUserData.role){
    changedData.role= role;
  }

  if (password || confirmPassword) {
    if (password !== confirmPassword) {
      errorBadge.textContent = "Las contraseñas no coinciden.";
      errorBadge.style.display = 'block';
      return;
    }
    if (password.length < 8) {
      errorBadge.textContent = "La contraseña debe tener al menos 8 caracteres.";
      errorBadge.style.display = 'block';
      return;
    }
  }

  try {

      // Actualizar perfil solamente si hay cambios
      if (Object.keys(changedData).length > 0) {
        // 1. Actualizar perfil
        const profileResponse = await fetch(`${API_BASE_URL.login}/admin/users/${originalUserData.user_id}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(changedData)
        });
        

        const profileData = await profileResponse.json();

        if (!profileResponse.ok) {
            throw new Error(profileData.error || 'Could not update profile');
        }

          // Actualizar los datos originales
          originalUserData = {
            user_id: targetUserId,
            username: username,
            name: name,
            email: email,
            avatar_id: avatarId,
            role: role
          };
      }

      // 2. Cambiar contraseña, si el usuario ha escrito una nueva
      if (password) {

          const passwordResponse = await fetch(`${API_BASE_URL.login}/admin/users/${targetUserId}/password`, {
              method: 'PATCH',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                  new_password: password
              })
          });

          const passwordData = await passwordResponse.json();

          if (!passwordResponse.ok) {
              throw new Error(
                  'Profile updated, but password could not be changed: ' +
                  (passwordData.error || 'Unknown error')
              );
          }
      }

      // Limpiar campos de contraseña
      document.getElementById('password').value = '';
      document.getElementById('confirm-password').value = '';

      successBadge.textContent = "Changes saved successfully";
      successBadge.style.display = 'block';

  } catch (error) {

      console.error('Error updating user:', error);

      errorBadge.textContent = error.message;
      errorBadge.style.display = 'block';
  }

});

document.getElementById('cancel-btn').addEventListener('click', () => {
  window.location.href = 'admin.html';
});

// ==========================================
// MODAL DE ELIMINAR USUARIO
// ==========================================
const deleteModal = document.getElementById('delete-modal');

document.getElementById('delete-account-btn').addEventListener('click', () => {
  deleteModal.style.display = 'flex';
});

document.getElementById('modal-cancel-btn').addEventListener('click', () => {
  deleteModal.style.display = 'none';
});

deleteModal.addEventListener('click', (e) => {
  if (e.target === deleteModal) {
    deleteModal.style.display = 'none';
  }
});

document.getElementById('modal-confirm-btn').addEventListener('click', async (e) => {
  
  const button = e.currentTarget;

  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  button.disabled = true;

  try {

      const response = await fetch(`${API_BASE_URL.login}/admin/users/${targetUserId}`, {
          method: 'DELETE',
          headers: {
              'Authorization': `Bearer ${token}`
          }
      });

      const data = await response.json();

      if (!response.ok) {
          throw new Error(data.error || 'Could not delete the account.');
      }


      window.location.href = 'admin.html';

  } catch (error) {

      console.error('Error deleting account:', error);

      // No borramos la sesión: la cuenta podría seguir existiendo
        alert(error.message || 'An error occurred while deleting the account.');

    } finally {
        button.disabled = false;
    }

  
});

document.addEventListener('DOMContentLoaded', loadUserData);