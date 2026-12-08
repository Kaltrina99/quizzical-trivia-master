import React from "react";
import { nanoid } from "nanoid";
import Confetti from "react-confetti";
import Footer from "./components/Footer";
import Introduction from "./components/Introduction";
import Question from "./components/Question";

const QUESTION_COUNT = 4;
const API_URL = `https://opentdb.com/api.php?amount=${QUESTION_COUNT}&type=multiple`;

function decodeHtml(value) {
  const textarea = document.createElement("textarea");
  textarea.innerHTML = value;
  return textarea.value;
}

function shuffleAnswers(answers) {
  const shuffledAnswers = [...answers];
  for (let index = shuffledAnswers.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffledAnswers[index], shuffledAnswers[randomIndex]] = [
      shuffledAnswers[randomIndex],
      shuffledAnswers[index],
    ];
  }
  return shuffledAnswers;
}

function createQuestions(results) {
  return results.map((result) => {
    const correctAnswer = decodeHtml(result.correct_answer);
    const answers = shuffleAnswers([
      ...result.incorrect_answers.map(decodeHtml),
      correctAnswer,
    ]).map((answer) => ({
      id: nanoid(),
      answer,
      correct: answer === correctAnswer,
      isHeld: false,
      checked: false,
    }));

    return {
      id: nanoid(),
      question: decodeHtml(result.question),
      answers,
    };
  });
}

export default function App() {
  const [welcome, setWelcome] = React.useState(true);
  const [hasStarted, setHasStarted] = React.useState(false);
  const [quizId, setQuizId] = React.useState(0);
  const [questions, setQuestions] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [score, setScore] = React.useState(0);
  const [checked, setChecked] = React.useState(false);

  React.useEffect(() => {
    if (!hasStarted) {
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");

    fetch(API_URL, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error("The trivia service is unavailable right now.");
        }
        return response.json();
      })
      .then((data) => {
        if (data.response_code !== 0 || data.results?.length !== QUESTION_COUNT) {
          throw new Error("We couldn't load a complete quiz. Please try again.");
        }
        setQuestions(createQuestions(data.results));
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Unable to load the quiz. Please try again.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [hasStarted, quizId]);

  function startQuiz() {
    setWelcome(false);
    setHasStarted(true);
    setLoading(true);
  }

  function newGame() {
    setChecked(false);
    setScore(0);
    setQuestions([]);
    setError("");
    setLoading(true);
    setQuizId((currentQuizId) => currentQuizId + 1);
  }

  function runHold(answerId, questionId) {
    if (checked) {
      return;
    }

    setQuestions((currentQuestions) =>
      currentQuestions.map((question) => {
        if (question.id !== questionId) {
          return question;
        }

        return {
          ...question,
          answers: question.answers.map((answer) => ({
            ...answer,
            isHeld: answer.id === answerId && !answer.isHeld,
          })),
        };
      })
    );
  }

  const allAnswersHeld =
    questions.length === QUESTION_COUNT &&
    questions.every((question) => question.answers.some((answer) => answer.isHeld));

  function checkAnswers() {
    if (!allAnswersHeld || checked) {
      return;
    }

    const reviewedQuestions = questions.map((question) => ({
      ...question,
      answers: question.answers.map((answer) => ({
        ...answer,
        checked: true,
        heldCorrect: answer.correct,
        heldIncorrect: answer.isHeld && !answer.correct,
      })),
    }));

    setScore(
      reviewedQuestions.filter((question) =>
        question.answers.some((answer) => answer.isHeld && answer.correct)
      ).length
    );
    setQuestions(reviewedQuestions);
    setChecked(true);
  }

  const questionElements = questions.map((question) => (
    <Question
      key={question.id}
      id={question.id}
      question={question.question}
      answers={question.answers}
      runHold={runHold}
    />
  ));

  return (
    <div className="app">
      <main className="main">
        {welcome ? (
          <Introduction handleClick={startQuiz} />
        ) : (
          <section className="app-container" aria-busy={loading}>
            {score === QUESTION_COUNT && checked && <Confetti />}
            <svg
              className="blobBL"
              viewBox="0 0 148 118"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              focusable="false"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M-5.55191 4.90596C35.9614 1.77498 82.2425 -9.72149 112.306 19.1094C145.581 51.0203 155.282 102.703 142.701 147.081C130.767 189.18 93.7448 220.092 51.8208 232.476C16.5281 242.902 -15.4332 218.605 -49.1007 203.738C-85.3375 187.737 -133.641 182.993 -145.741 145.239C-158.358 105.868 -132.269 64.5881 -103.064 35.3528C-77.7328 9.99541 -41.2727 7.60006 -5.55191 4.90596Z"
                fill="#DEEBF8"
              />
            </svg>

            {loading ? (
              <p className="quiz-message" role="status">
                Loading questions…
              </p>
            ) : error ? (
              <div className="quiz-message" role="alert">
                <p>{error}</p>
                <button onClick={newGame} className="btn btn-main">
                  Try again
                </button>
              </div>
            ) : (
              <>
                {questionElements}
                <div className="btn-container">
                  {checked ? (
                    <div className="quiz-actions">
                      <p className="score" role="status">
                        You answered{" "}
                        <span className="score-number">{score}</span> out of{" "}
                        {QUESTION_COUNT} correctly.
                      </p>
                      <button onClick={newGame} className="btn btn-main">
                        Play again
                      </button>
                    </div>
                  ) : (
                    <button
                      disabled={!allAnswersHeld}
                      onClick={checkAnswers}
                      className="btn btn-main"
                    >
                      {allAnswersHeld
                        ? "Check answers"
                        : "Select one answer for each question"}
                    </button>
                  )}
                </div>
              </>
            )}

            <svg
              className="blobTR"
              viewBox="0 0 194 197"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              focusable="false"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M99.4095 81.3947C71.1213 50.8507 33.3179 21.7816 37.1727 -19.6933C41.4394 -65.599 75.8541 -105.359 118.419 -123.133C158.797 -139.994 206.035 -130.256 241.822 -105.149C271.947 -84.0141 272.823 -43.8756 282.141 -8.27104C292.17 30.0508 318.521 70.8106 296.501 103.779C273.539 138.159 224.991 143.432 183.931 138.768C148.318 134.723 123.751 107.677 99.4095 81.3947Z"
                fill="#FFFAD1"
              />
            </svg>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
