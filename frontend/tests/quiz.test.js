
 // @vitest-environment jsdom

import {
    describe,
    it,
    expect,
    beforeEach,
    afterEach,
    vi
} from 'vitest';

let registeredListeners = [];
let originalAddEventListener;

describe('Quiz functionality', () => {

    const gameData = {
        game_id: 'game123',
        question: {
            question_id: 'question1',
            question: 'What is the capital of France?',
            answers: ['Madrid', 'Paris', 'Rome', 'Berlin']
        }
    };

    beforeEach(async () => {
        vi.resetModules();
        registeredListeners = [];

        originalAddEventListener = document.addEventListener.bind(document);

        vi.spyOn(document, 'addEventListener').mockImplementation(
            (type, listener, options) => {
                if (type === 'DOMContentLoaded') {
                    registeredListeners.push(listener);
                }

                return originalAddEventListener(type, listener, options);
            }
        );
        vi.useFakeTimers();

        document.body.innerHTML = `
            <span id="question-number">1</span>
            <span id="timer-seconds">0</span>
            <h2 id="question-text"></h2>

            <button class="answer-btn" data-index="0"></button>
            <button class="answer-btn" data-index="1"></button>
            <button class="answer-btn" data-index="2"></button>
            <button class="answer-btn" data-index="3"></button>
        `;

        localStorage.clear();
        sessionStorage.clear();

        localStorage.setItem('accessToken', 'access123');
        sessionStorage.setItem('currentGame', JSON.stringify(gameData));

        vi.stubGlobal('API_BASE_URL', { game: '' });
        vi.stubGlobal('alert', vi.fn());

        globalThis.fetch = vi.fn();

        await import('../js/quiz.js');

        document.dispatchEvent(new Event('DOMContentLoaded'));
    });

    afterEach(() => {
        registeredListeners.forEach(listener => {
            document.removeEventListener('DOMContentLoaded', listener);
        });

        vi.restoreAllMocks();
        vi.clearAllTimers();
        vi.useRealTimers();
    });

    it('should display the question and its answers', () => {
        expect(document.getElementById('question-number').textContent)
            .toBe('question1');

        expect(document.getElementById('question-text').textContent)
            .toBe('What is the capital of France?');

        const buttons = document.querySelectorAll('.answer-btn');

        expect(buttons[0].textContent).toBe('Madrid');
        expect(buttons[1].textContent).toBe('Paris');
        expect(buttons[2].textContent).toBe('Rome');
        expect(buttons[3].textContent).toBe('Berlin');

        buttons.forEach(button => {
            expect(button.disabled).toBe(false);
        });
    });

    it('should update the timer every second', () => {
        vi.advanceTimersByTime(3000);

        expect(document.getElementById('timer-seconds').textContent)
            .toBe('3');
    });

    it('should submit an answer successfully', async () => {
        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                is_correct: true,
                correct_answer: 'Paris',
                completed: false,
                next_question: {
                    question_id: 'question2',
                    question: 'Next question',
                    answers: ['A', 'B', 'C', 'D']
                }
            })
        });

        document.querySelectorAll('.answer-btn')[1].click();

        await vi.waitFor(() => {
            expect(
                sessionStorage.getItem('lastAnswerResult')
            ).not.toBeNull();
        });

        const [url, options] = fetch.mock.calls[0];

        expect(url).toBe('/game/game123/answer');
        expect(options.method).toBe('POST');

        expect(options.headers).toEqual({
            'Content-Type': 'application/json',
            Authorization: 'Bearer access123'
        });

        expect(JSON.parse(options.body)).toEqual({
            question_id: 'question1',
            answer: 1
        });

        expect(JSON.parse(sessionStorage.getItem('lastAnswerResult')))
            .toEqual({
                isCorrect: true,
                question: 'What is the capital of France?',
                correctAnswer: 'Paris',
                completed: false
            });

        expect(JSON.parse(sessionStorage.getItem('currentGame')))
            .toEqual({
                game_id: 'game123',
                question: {
                    question_id: 'question2',
                    question: 'Next question',
                    answers: ['A', 'B', 'C', 'D']
                }
            });
    });

    it('should show an error and allow retrying if answer submission fails', async () => {
        fetch.mockResolvedValueOnce({
            ok: false,
            json: async () => ({
                error: 'Could not submit answer'
            })
        });

        document.querySelectorAll('.answer-btn')[0].click();

        await vi.waitFor(() => {
            expect(alert).toHaveBeenCalledWith('Could not submit answer');
        });

        document.querySelectorAll('.answer-btn').forEach(button => {
            expect(button.disabled).toBe(false);
        });
    });

    it('should allow retrying after a network error', async () => {
        fetch.mockRejectedValueOnce(new Error('Network error'));

        document.querySelectorAll('.answer-btn')[0].click();

        await vi.waitFor(() => {
            expect(alert).toHaveBeenCalledWith('Network error');
        });

        document.querySelectorAll('.answer-btn').forEach(button => {
            expect(button.disabled).toBe(false);
        });
    });

});
