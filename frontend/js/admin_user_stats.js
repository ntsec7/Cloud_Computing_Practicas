const params = new URLSearchParams(window.location.search);
const targetUsername = params.get('username');
const targetUserId= params.get('user_id');

function renderStats({ correct, incorrect, total, accuracy, avgTime }) {
  document.getElementById('correct-answers').textContent = correct;
  document.getElementById('incorrect-answers').textContent = incorrect;
  document.getElementById('total-answers').textContent = total;
  document.getElementById('accuracy-rate').textContent = `${accuracy.toFixed(1)}%`;
  document.getElementById('avg-time').textContent = `${avgTime.toFixed(1)}s`;

  const bar = document.getElementById('accuracy-bar');
  bar.style.width = `${Math.min(Math.max(accuracy, 0), 100)}%`;
}

async function loadUserStats() {

  const token = localStorage.getItem('accessToken');

  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  if (!targetUserId) {
    errorBadge.textContent = 'User ID not provided.';
    errorBadge.style.display = 'block';
    return;
  }

  const errorBadge = document.getElementById('stats-error');
  errorBadge.style.display = 'none';

  if (targetUsername) {
    document.getElementById('stats-title').textContent = `Stats for ${targetUsername}`;
  }

  try {

    const response = await fetch(`${API_BASE_URL.statistics}/statistics/user/${targetUserId}`, {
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

    renderStats({ correct, incorrect, total, accuracy, avgTime });
  } catch (error) {
    console.error('Error loading user statistics:', error);
    errorBadge.textContent = "User statistics couldn'b be loaded";
    errorBadge.style.display = 'block';
  }
}

document.addEventListener('DOMContentLoaded', loadUserStats);