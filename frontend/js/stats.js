function renderStats({ correct, incorrect, total, accuracy, avgTime }) {
  document.getElementById('correct-answers').textContent = correct;
  document.getElementById('incorrect-answers').textContent = incorrect;
  document.getElementById('total-answers').textContent = total;
  document.getElementById('accuracy-rate').textContent = `${accuracy.toFixed(1)}%`;
  document.getElementById('avg-time').textContent = `${avgTime.toFixed(1)}s`;

  // Animación de la barra de progreso
  const bar = document.getElementById('accuracy-bar');
  bar.style.width = `${Math.min(Math.max(accuracy, 0), 100)}%`;
}

async function loadStats() {

  const token = localStorage.getItem('accessToken');

  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  const errorBadge = document.getElementById('stats-error');
  errorBadge.style.display = 'none';

  try {

    // Obtener el ID del usuario
    let userId = localStorage.getItem('userId');

    // Si todavía no está guardado, lo obtenemos de /auth/me
    if (!userId) {

        const userResponse = await fetch(`${API_BASE_URL.login}/auth/me`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const userData = await userResponse.json();

        if (!userResponse.ok) {
            throw new Error(userData.error || 'Could not load user data.');
        }

        userId = userData.user_id;
        localStorage.setItem('userId', userId);
    }

    //Obtener las estadísticas
    const response = await fetch(`${API_BASE_URL.statistics}/statistics/user/${userId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Error loading statistics');

    const correct = data.correct_answers;
    const incorrect = data.incorrect_answers;
    const total = data.total_questions;
    const accuracy = data.accuracy;
    const avgTime = data.average_response_time;

    renderStats({ correct, incorrect, total, accuracy, avgTime });

  } catch (error) {
    console.error('Error loading statistics:', error);

    errorBadge.textContent = "Statistics couldn't be loaded.";
    errorBadge.style.display = 'block';
  }
}

document.addEventListener('DOMContentLoaded', loadStats);