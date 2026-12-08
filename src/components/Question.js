import React from "react";
import Answer from "./Answer";

export default function Question(props) {
  const answerElements = props.answers.map((answer) => {
    return (
      <Answer
        key={answer.id}
        answer={answer.answer}
        isHeld={answer.isHeld}
        correct={answer.correct}
        heldIncorrect={answer.heldIncorrect}
        checked={answer.checked}
        runHold={() => props.runHold(answer.id, props.id)}
      />
    );
  });

  return (
    <section className="question">
      <h2 className="question-title" id={`question-${props.id}`}>
        {props.question}
      </h2>
      <div
        className="container-answers"
        role="group"
        aria-labelledby={`question-${props.id}`}
      >
        {answerElements}
      </div>
    </section>
  );
}
