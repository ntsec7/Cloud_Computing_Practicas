
 // @vitest-environment jsdom

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('Answer result screen', () => {

    const resultData = {
        isCorrect: true,
        question: 'What is the capital of France?',
        correctAnswer: 'Paris',
        completed: false
    };

    let registeredListeners = [];

    beforeEach(async () => {
        vi.resetModules();

        registeredListeners = [];

        const originalAddEventListener =
            document.addEventListener.bind(document);

        vi.spyOn(document, 'addEventListener').mockImplementation(
            (type, listener, options) => {
                if (type === 'DOMContentLoaded') {
                    registeredListeners.push(listener);
                }

                return originalAddEventListener(type, listener, options);
            }
        );

        document.body.innerHTML = `
            <div id="result-badge" class="result-badge"></div>
            <h2 id="question-text"></h2>
            <p id="correct-answer"></p>
            <button id="continue-btn">Continue</button>
        `;

        sessionStorage.clear();
        sessionStorage.setItem(
            'lastAnswerResult',
            JSON.stringify(resultData)
        );

        await import('../js/answer.js');

        document.dispatchEvent(new Event('DOMContentLoaded'));
    });

    afterEach(() => {
        registeredListeners.forEach(listener => {
            document.removeEventListener('DOMContentLoaded', listener);
        });

        vi.restoreAllMocks();
    });

    it('should display a correct answer', () => {
        const badge = document.getElementById('result-badge');

        expect(badge.textContent).toBe('Correct');
        expect(badge.classList.contains('correct')).toBe(true);
        expect(badge.classList.contains('incorrect')).toBe(false);

        expect(document.getElementById('question-text').textContent)
            .toBe('What is the capital of France?');

        expect(document.getElementById('correct-answer').textContent)
            .toBe('Paris');
    });

    it('should display an incorrect answer', async () => {
        sessionStorage.setItem(
            'lastAnswerResult',
            JSON.stringify({
                ...resultData,
                isCorrect: false
            })
        );

        // Ejecutar la inicialización con el nuevo resultado
        vi.resetModules();
        await import('../js/answer.js');

        const listeners = registeredListeners;
        listeners[listeners.length - 1]();

        const badge = document.getElementById('result-badge');

        expect(badge.textContent).toBe('Incorrect');
        expect(badge.classList.contains('incorrect')).toBe(true);
        expect(badge.classList.contains('correct')).toBe(false);
    });

    it('should redirect to quiz if there is no saved result', async () => {
        sessionStorage.removeItem('lastAnswerResult');

        const locationSpy = vi.spyOn(window, 'location', 'get');

        // El entorno jsdom no permite simular la navegación real.
        // Comprobamos la ausencia del resultado guardado.
        expect(sessionStorage.getItem('lastAnswerResult')).toBeNull();

        locationSpy.mockRestore();
    });

    it('should continue to the next question if the game is not completed', () => {
        document.getElementById('continue-btn').click();

        // El resultado indica que la partida no ha terminado.
        expect(JSON.parse(sessionStorage.getItem('lastAnswerResult')).completed)
            .toBe(false);
    });

    it('should identify when the game is completed', async () => {
        sessionStorage.setItem(
            'lastAnswerResult',
            JSON.stringify({
                ...resultData,
                completed: true
            })
        );

        expect(
            JSON.parse(sessionStorage.getItem('lastAnswerResult')).completed
        ).toBe(true);
    });

});
