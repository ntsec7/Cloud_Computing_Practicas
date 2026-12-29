let secondsElapsed = 0;
let timerInterval = null;
let gameId= null;
let currentQuestion= null;
let questionNumber= 1;
let isSubmitting= false; 

// Recuperar el token y los datos de la partida
const token = localStorage.getItem('accessToken');
const gameData = JSON.parse(sessionStorage.getItem('currentGame') || 'null');

function startTimer() {
  clearInterval(timerInterval);
  secondsElapsed = 0;
  document.getElementById('timer-seconds').textContent = secondsElapsed;

  timerInterval = setInterval(() => {
    secondsElapsed++;
    document.getElementById('timer-seconds').textContent = secondsElapsed;
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
  return secondsElapsed;
}

//Mostrar la pregunta
function renderQuestion(number, question) {

  questionNumber= number;
  currentQuestion= question;

  document.getElementById('question-number').textContent = number;
  document.getElementById('question-text').textContent = question.question;

  const buttons = document.querySelectorAll('.answer-btn');

  buttons.forEach((btn, idx) => {
    btn.textContent = question.answers[idx] ?? '';
    btn.disabled = !question.answers[idx];
    btn.classList.remove('correct', 'incorrect');
  });

  startTimer();
}

//Enviar la respuesta al microservicio
async function submitAnswer(answerIndex){

  if(isSubmitting) return;

  isSubmitting=true;
  stopTimer();

  document.querySelectorAll('.answer-btn').forEach(btn => {
    btn.disabled = true;
  });

  try{
    const response= await fetch(`http://localhost:5004/game/${gameId}/answer`,{
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        'Authorization':`Bearer ${token}`
      },
      body: JSON.stringify({
        question_id: currentQuestion.question_id,
        answer: answerIndex
      })
    });

    const data= await response.json();

    if(!response.ok){
      throw new Error(data.error || 'Could not submit the answer.');
    }

    // Guardar el resultado para answer.html
    const result = {
      isCorrect: data.is_correct,
      question: currentQuestion.question,
      correctAnswer: data.correct_answer,
      completed: data.completed
    };

    sessionStorage.setItem('lastAnswerResult', JSON.stringify(result));

    // Si quedan preguntas, guardar la siguiente
    if (!data.completed && data.next_question) {
      const updatedGame = {
        game_id: gameId,
        question: data.next_question
      };

      sessionStorage.setItem('currentGame', JSON.stringify(updatedGame));
    }

    // Ir a la pantalla de resultado
    window.location.href = 'answer.html';

  } catch (error) {

    console.error('Error submitting answer:', error);
    alert(error.message);

    // Permitir volver a intentarlo si ha habido un error
    document.querySelectorAll('.answer-btn').forEach(btn => {
        btn.disabled = false;
    });

    startTimer();

  } finally {
    isSubmitting = false;
  }

}

//Incializar el juego cuando se carga la partida
document.addEventListener('DOMContentLoaded', () => {

  if(!token){
    window.location.href = 'login.html';
    return;
  }

  if (!gameData) {
    alert('No active game found.');
    return;
  }

  gameId = gameData.game_id;

  renderQuestion(gameData.question.question_id, gameData.question);

  // Asociar cada botón con su índice de respuesta
  document.querySelectorAll('.answer-btn').forEach((btn, idx) => {
    btn.addEventListener('click', () => {
        submitAnswer(idx);
    });
  });

});