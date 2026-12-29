function renderGameResults({ correct, incorrect, total, accuracy, avgTime }) {
  document.getElementById('correct-answers').textContent = correct;
  document.getElementById('incorrect-answers').textContent = incorrect;
  document.getElementById('total-answers').textContent = total;
  document.getElementById('accuracy-rate').textContent = `${accuracy.toFixed(1)}%`;
  document.getElementById('avg-time').textContent = `${avgTime.toFixed(1)}s`;

  const bar = document.getElementById('accuracy-bar');
  bar.style.width = `${Math.min(Math.max(accuracy, 0), 100)}%`;
}

document.getElementById('continue-btn').addEventListener('click', () => {
  // Limpia los datos de la partida terminada y vuelve al menú principal de juego
  sessionStorage.removeItem('currentGame');
  sessionStorage.removeItem('lastAnswerResult');
  window.location.href = 'game.html';
});

document.addEventListener('DOMContentLoaded', async () => {

  const token = localStorage.getItem('accessToken');
  const errorBadge = document.getElementById('error-message');

  if (!token) {
    window.location.href = 'login.html';
    return;
  }
  
  const saved = sessionStorage.getItem('currentGame');

  const game = JSON.parse(saved);

  try{

    const response = await fetch(`${API_BASE_URL.statistics}/statistics/game/${game.game_id}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Error loading statistics');

    const correct = data.correct_answers;
    const incorrect = data.incorrect_answers;
    const total = data.total_questions;
    const accuracy = data.accuracy;
    const avgTime = data.average_response_time;

    renderGameResults({ correct, incorrect, total, accuracy, avgTime });

  } catch (e){
    console.error('Error loading statistics:', e);

    errorBadge.textContent = "Statistics couldn't be loaded.";
    errorBadge.style.display = 'block';

  }

});