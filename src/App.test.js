import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, within } from "@testing-library/react";
import App from "./App";

jest.mock("nanoid", () => {
  let id = 0;
  return { nanoid: () => `test-id-${++id}` };
});
jest.mock("react-confetti", () => () => null);

function createQuizResponse() {
  return {
    response_code: 0,
    results: Array.from({ length: 4 }, (_, index) => ({
      question: `Question ${index + 1} &amp; trivia`,
      correct_answer: index === 0 ? "Correct &amp; one" : `Correct ${index + 1}`,
      incorrect_answers: [
        `Wrong ${index + 1}`,
        `Alternative ${index + 1}`,
        `Option ${index + 1}`,
      ],
    })),
  };
}

function mockSuccessfulQuiz() {
  global.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve(createQuizResponse()),
  });
}

beforeEach(() => {
  global.fetch = jest.fn();
});

afterEach(() => {
  delete global.fetch;
});

test("loads a quiz on demand and allows one answer per question", async () => {
  mockSuccessfulQuiz();
  render(<App />);

  expect(global.fetch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Start Quiz" }));

  const firstQuestion = await screen.findByRole("group", {
    name: "Question 1 & trivia",
  });
  const firstWrongAnswer = within(firstQuestion).getByRole("button", {
    name: "Wrong 1",
  });
  const firstCorrectAnswer = within(firstQuestion).getByRole("button", {
    name: "Correct & one",
  });
  const checkButton = screen.getByRole("button", {
    name: "Select one answer for each question",
  });

  fireEvent.click(firstWrongAnswer);
  fireEvent.click(firstCorrectAnswer);

  expect(firstWrongAnswer).toHaveAttribute("aria-pressed", "false");
  expect(firstCorrectAnswer).toHaveAttribute("aria-pressed", "true");
  expect(checkButton).toBeDisabled();

  for (let index = 2; index <= 4; index += 1) {
    const question = await screen.findByRole("group", {
      name: `Question ${index} & trivia`,
    });
    fireEvent.click(
      within(question).getByRole("button", { name: `Correct ${index}` })
    );
  }

  fireEvent.click(screen.getByRole("button", { name: "Check answers" }));
  expect(await screen.findByRole("status")).toHaveTextContent(
    "You answered 4 out of 4 correctly."
  );
});

test("shows a recoverable error and retries the quiz request", async () => {
  global.fetch
    .mockRejectedValueOnce(new Error("Network unavailable"))
    .mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(createQuizResponse()),
    });

  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Start Quiz" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Network unavailable"
  );
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));

  expect(
    await screen.findByRole("group", { name: "Question 1 & trivia" })
  ).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledTimes(2);
});
