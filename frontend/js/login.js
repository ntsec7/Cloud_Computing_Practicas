document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const errorBadge = document.getElementById('error-message');

  try {
    
    const response = await fetch('http://localhost:5003/auth/login',{
      method:'POST',
      headers:{
        'Content-Type':'application/json'
      },
      body:JSON.stringify({
        email:email,
        password:password
      })
    });

    const data= await response.json();


    if (!response.ok) {
      if (response.status === 401) {
          throw new Error('Incorrect email or password.');
      }

      throw new Error(data.error || 'An unexpected error occurred.');
    }

    //Guardamos los tokens
    localStorage.setItem('accessToken', data.tokens.access_token);
    localStorage.setItem('idToken', data.tokens.id_token);
    localStorage.setItem('refreshToken', data.tokens.refresh_token);

    //Guardamos el correo del usuario
    localStorage.setItem('currentUser', email);

    const userResponse = await fetch('http://localhost:5003/auth/me', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${data.tokens.access_token}`
        }
    });

    const userData = await userResponse.json();

    if (!response.ok) {
        throw new Error(userData.error || 'Could not load user data.');
    }

    if (userData.role==="admin"){
      window.location.href = 'admin.html';
    } else{
      window.location.href = 'game.html';
    }
  
  } catch (error) {
    console.error('Error en login:', error);

    errorBadge.textContent = error.message;
    errorBadge.style.display = 'block';

    // Eliminar los tokens si el inicio de sesión o la carga del perfil fallan
    localStorage.removeItem('accessToken');
    localStorage.removeItem('idToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('currentUser');
  }
});