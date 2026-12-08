import React from "react";

export default function Answer(props) {
  const answerClassName = [
    "answer",
    props.isHeld && !props.checked && "answer--selected",
    props.checked && props.correct && "answer--correct",
    props.checked && props.heldIncorrect && "answer--incorrect",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      className={answerClassName}
      aria-pressed={props.isHeld}
      disabled={props.checked}
      onClick={props.runHold}
    >
      {props.answer}
    </button>
  );
}
