document.getElementById('new-game-btn').addEventListener('click', async () => {

  const token = localStorage.getItem('accessToken');

  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  const difficulty = document.getElementById('difficulty').value;
  const categoryId = parseInt(document.getElementById('category').value, 10);

  //Añadimos los campos que se enviarán
  const sendData={};

  if(difficulty){
    sendData.difficulty=difficulty;
  }

  if(!isNaN(categoryId)){
    sendData.category=categoryId;
  }

  try{

    const response = await fetch('http://localhost:5004/game/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(sendData)
    });

    const data= await response.json();

    if (!response.ok) {
        throw new Error(data.error || 'Could not create the game.');
    }

    // Guardar los datos de la partida
    sessionStorage.setItem('currentGame', JSON.stringify(data));

    window.location.href = 'quiz.html';

  }catch (e){

    console.error('Error creating game:', error);
    alert(e.message || 'Error creating the game.');

  }

});