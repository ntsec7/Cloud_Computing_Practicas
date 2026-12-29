function renderResult({ isCorrect, question, correctAnswer }) {
  const badge = document.getElementById('result-badge');

  badge.textContent = isCorrect ? 'Correct' : 'Incorrect';
  badge.classList.remove('correct', 'incorrect');
  badge.classList.add(isCorrect ? 'correct' : 'incorrect');

  document.getElementById('question-text').textContent = question;
  document.getElementById('correct-answer').textContent = correctAnswer;
}

document.addEventListener('DOMContentLoaded', () => {
  
  const saved = sessionStorage.getItem('lastAnswerResult');

  if (!saved) {
    window.location.href = 'quiz.html';
    return;
  }

  const result= JSON.parse(saved);

  renderResult(result);

  document.getElementById('continue-btn').addEventListener('click', () => {

    if (result.completed) {
      window.location.href = 'results.html';
    } else {
      window.location.href = 'quiz.html';
    }

  });
});