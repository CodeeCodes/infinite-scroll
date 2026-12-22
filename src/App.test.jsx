import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "./App";

const photos = (from, count) =>
  Array.from({ length: count }, (_, i) => ({
    id: String(from + i),
    author: `Person ${from + i}`,
    url: "https://example.com",
  }));
const answer = (data) => Promise.resolve({ ok: true, json: async () => data });

let reachEnd;
beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  globalThis.fetch = vi.fn();
  globalThis.IntersectionObserver = class {
    constructor(callback) {
      reachEnd = () => callback([{ isIntersecting: true }]);
    }
    observe() {}
    disconnect() {}
  };
});
afterEach(cleanup);

test("reaching the end adds the next page, until there are no more", async () => {
  fetch.mockReturnValueOnce(answer(photos(0, 24))).mockReturnValueOnce(answer(photos(24, 3)));
  render(<App />);
  await screen.findByText("Person 0");
  act(() => reachEnd());
  await screen.findByText("Person 26");
  expect(screen.getByText("Person 0")).toBeTruthy();
  expect(screen.getByText("That's every photo.")).toBeTruthy();
  expect(fetch.mock.calls[1][0]).toContain("page=2");
});

test("a failed load can be retried", async () => {
  fetch.mockReturnValueOnce(Promise.reject(new Error("down"))).mockReturnValueOnce(answer(photos(0, 1)));
  render(<App />);
  fireEvent.click(await screen.findByText("Try again"));
  await screen.findByText("Person 0");
});
