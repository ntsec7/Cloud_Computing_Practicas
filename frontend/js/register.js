// Lógica del desplegable de avatares con imágenes
const dropdown = document.getElementById('avatar-dropdown');
const trigger = document.getElementById('avatar-trigger');
const options = document.querySelectorAll('.custom-option');
const hiddenInput = document.getElementById('avatar');
const selectedImg = document.getElementById('selected-avatar-img');
const selectedText = document.getElementById('selected-avatar-text');

//Elementos del formulario
const form= document.getElementById('register-form');

// Abrir / cerrar al hacer clic en el selector
trigger.addEventListener('click', () => {
  dropdown.classList.toggle('open');
});

// Seleccionar un avatar
options.forEach(option => {
  option.addEventListener('click', () => {
    options.forEach(opt => opt.classList.remove('selected'));
    option.classList.add('selected');

    const value = option.getAttribute('data-value');
    const imgSrc = option.getAttribute('data-img');

    hiddenInput.value = value;
    selectedImg.src = imgSrc;
    selectedImg.style.display = 'block';
    selectedText.style.display = 'none'; //Que no se vea el texto, solo el avatar

    dropdown.classList.remove('open');
  });
});

// Cerrar el desplegable si el usuario hace clic fuera
document.addEventListener('click', (e) => {
  if (!dropdown.contains(e.target)) {
    dropdown.classList.remove('open');
  }
});

//Enviar formulario de registro
form.addEventListener('submit', async (e) => {

  e.preventDefault();
  
  // Comprobar validaciones HTML
  if (!form.checkValidity()) {
    form.reportValidity(); // Fuerza al navegador a mostrar el mensaje flotante del pattern
    return;
  }
  
  const username = document.getElementById('username').value.trim();
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirm-password').value;
  const errorBadge = document.getElementById('error-message');
  const successBadge = document.getElementById('success-message');
  const avatarId = hiddenInput.value;

  // Limpiar mensajes previos
  errorBadge.style.display = 'none';
  errorBadge.textContent = '';
  successBadge.style.display = 'none';
  successBadge.textContent = '';

  // Validación 1: Longitud mínima de contraseña
  if (password.length < 8) {
    errorBadge.textContent = "Password must have at least 8 characters.";
    errorBadge.style.display = 'block';
    return;
  }

  // Validación 2: Coincidencia de contraseñas
  if (password !== confirmPassword) {
    errorBadge.textContent = "The passwords don't match";
    errorBadge.style.display = 'block';
    return;
  }

  // Validar avatar
  if (!avatarId) {
      errorBadge.textContent = 'Please choose a profile image.';
      errorBadge.style.display = 'block';
      return;
  }

  try {
    
    // Petición al microservicio de Login
    const response = await fetch(`${API_BASE_URL.login}/auth/register`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            username: username,
            name: name,
            email: email,
            password: password,
            avatar_id: avatarId
        })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || 'Registration failed.');
    }

    //Mensaje de exito
    successBadge.textContent = "New account created successfully!";
    successBadge.style.display = 'block';

    //Redirige tras 1.5 segundos
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1500);

  } catch (error) {
    console.error('Error en registro:', error);

    errorBadge.textContent = error.message || "Error connecting with the server.";
    errorBadge.style.display = 'block';
  }
});