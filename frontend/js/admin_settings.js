// ==========================================
// DESPLEGABLE DE AVATARES (igual que register.js)
// ==========================================
const dropdown = document.getElementById('avatar-dropdown');
const trigger = document.getElementById('avatar-trigger');
const options = document.querySelectorAll('.custom-option');
const hiddenInput = document.getElementById('avatar');
const selectedImg = document.getElementById('selected-avatar-img');
const selectedText = document.getElementById('selected-avatar-text');

trigger.addEventListener('click', () => {
  dropdown.classList.toggle('open');
});

options.forEach(option => {
  option.addEventListener('click', () => {
    options.forEach(opt => opt.classList.remove('selected'));
    option.classList.add('selected');

    hiddenInput.value = option.getAttribute('data-value');
    selectedImg.src = option.getAttribute('data-img');
    selectedImg.style.display = 'block';
    selectedText.style.display = 'none';

    dropdown.classList.remove('open');
  });
});

document.addEventListener('click', (e) => {
  if (!dropdown.contains(e.target)) {
    dropdown.classList.remove('open');
  }
});

// =========================================
// CARGAR DATOS
// =========================================

async function loadUserData() {

    const token = localStorage.getItem('accessToken');

    // Comprobar que hay una sesión iniciada
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    try {

        const response = await fetch('http://localhost:5003/auth/me', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Could not load user data.');
        }

        // Rellenar los campos
        document.getElementById('username').value = data.username;
        document.getElementById('name').value = data.name;
        document.getElementById('email').value = data.email;
        document.getElementById('role').value= data.role;

        // Seleccionar el avatar actual
        hiddenInput.value = data.avatar_id;

        const selectedOption = document.querySelector(
            `.custom-option[data-value="${data.avatar_id}"]`
        );

        if (selectedOption) {

            options.forEach(opt => opt.classList.remove('selected'));

            selectedOption.classList.add('selected');

            selectedImg.src = selectedOption.getAttribute('data-img');
            selectedImg.style.display = 'block';
            selectedText.style.display = 'none';
        }

      originalUserData = {
          username: data.username,
          name: data.name,
          avatar_id: data.avatar_id,
          role:data.role
      };

    } catch (error) {

        console.error('Error loading user data:', error);

        alert('Your session has expired or your profile could not be loaded.');

        localStorage.clear();
        window.location.href = 'login.html';
    }
}

// Cargar los datos al entrar en Settings
let originalUserData = {};
loadUserData();

// ==========================================
// GUARDAR Y CANCELAR CAMBIOS
// ==========================================
document.getElementById('admin-settings-form').addEventListener('submit', async (e) => {

  e.preventDefault();

  const form = e.target;

  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const token = localStorage.getItem('accessToken');

  if (!token) {
      window.location.href = 'login.html';
      return;
  }

  // Datos del perfil
  const username = document.getElementById('username').value.trim();
  const name = document.getElementById('name').value.trim();
  const avatarId = document.getElementById('avatar').value;
  const role= document.getElementById('role').value;


  //Datos de la contraseña
  const currentPassword = document.getElementById('current-password').value;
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

  if (avatarId !== originalUserData.avatar_id) {
      changedData.avatar_id = avatarId;
  }

  if(role !== originalUserData.role){
    changedData.role = role;
  }

  // Solo validar contraseñas si el usuario ha escrito algo para cambiarla
  // Validar cambio de contraseña
  if (password || confirmPassword || currentPassword) {

      if (!currentPassword) {
          errorBadge.textContent = "Enter your current password";
          errorBadge.style.display = 'block';
          return;
      }

      if(!password){
        errorBadge.textContent = "Enter your new password";
        errorBadge.style.display = 'block';
        return;
      }

      if(!confirmPassword){
        errorBadge.textContent = "Enter your repeat password";
        errorBadge.style.display = 'block';
        return;
      }

      if ( password !== confirmPassword) {
          errorBadge.textContent = "Passwords don't match";
          errorBadge.style.display = 'block';
          return;
      }

      if (password.length < 8) {
          errorBadge.textContent = "Password must be at least 8 characters long";
          errorBadge.style.display = 'block';
          return;
      }
  }

  try {

      // Actualizar perfil solamente si hay cambios
      if (Object.keys(changedData).length > 0) {
        // 1. Actualizar perfil
        const profileResponse = await fetch('http://localhost:5003/auth/me', {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                username: username,
                name: name,
                avatar_id: avatarId,
                role: role
            })
        });

        const profileData = await profileResponse.json();

        if (!profileResponse.ok) {
            throw new Error(profileData.error || 'Could not update profile');
        }

        if(changedData.role){
          //Si cambio el rol cambio de página
          window.location.href = 'settings.html';
        }

        // Actualizar los datos originales
        originalUserData = {
          username: username,
          name: name,
          avatar_id: avatarId,
          role: role
        };
      }

      // 2. Cambiar contraseña, si el usuario ha escrito una nueva
      if (password) {

          const passwordResponse = await fetch('http://localhost:5003/auth/change-password', {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                  previous_password: currentPassword,
                  proposed_password: password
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
      document.getElementById('current-password').value = '';
      document.getElementById('password').value = '';
      document.getElementById('confirm-password').value = '';

      successBadge.textContent = "Changes saved successfully";
      successBadge.style.display = 'block';

  } catch (error) {

      console.error('Error updating user:', error);

      errorBadge.textContent = error.message;
      errorBadge.style.display = 'block';
  }

  successBadge.textContent = "Successful change";
  successBadge.style.display = 'block';
});

document.getElementById('cancel-btn').addEventListener('click', () => {
  window.location.href = 'game.html';
});

// ==========================================
// MODAL DE ELIMINAR CUENTA
// ==========================================
const deleteModal = document.getElementById('delete-modal');

document.getElementById('delete-account-btn').addEventListener('click', () => {
  deleteModal.style.display = 'flex';
});

document.getElementById('modal-cancel-btn').addEventListener('click', () => {
  deleteModal.style.display = 'none';
});

// Cerrar el modal al hacer clic fuera de la tarjeta
deleteModal.addEventListener('click', (e) => {
  if (e.target === deleteModal) {
    deleteModal.style.display = 'none';
  }
});

document.getElementById('modal-confirm-btn').addEventListener('click', async () => {

  const token = localStorage.getItem('accessToken');
  const button = document.getElementById('modal-confirm-btn');

  if (!token) {
      alert('Your session has expired. Please log in again.');
      window.location.href = 'login.html';
      return;
  }

  button.disabled = true;

  try {

      const response = await fetch('http://localhost:5003/auth/account', {
          method: 'DELETE',
          headers: {
              'Authorization': `Bearer ${token}`
          }
      });

      const data = await response.json();

      if (!response.ok) {
          throw new Error(data.error || 'Could not delete the account.');
      }

      // La cuenta se ha eliminado correctamente
      localStorage.removeItem('accessToken');
      localStorage.removeItem('idToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('currentUser');

      alert('Your account has been deleted successfully.');

      //Redirige tras 1.5 segundos
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 1500);

  } catch (error) {

      console.error('Error deleting account:', error);

      // No borramos la sesión: la cuenta podría seguir existiendo
        alert(error.message || 'An error occurred while deleting your account.');

    } finally {
        button.disabled = false;
    }
  
});


// ==========================================
// CERRAR SESIÓN
// ==========================================
document.getElementById('logout-btn').addEventListener('click', async () => {

    const token = localStorage.getItem('accessToken');

    try {

        const response = await fetch('http://localhost:5003/auth/logout', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.error || 'Error al cerrar sesión');
        }

    } catch (error) {
        console.error('Error al cerrar sesión:', error);

    } finally {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('idToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('currentUser');

        window.location.href = 'login.html';
    }
});