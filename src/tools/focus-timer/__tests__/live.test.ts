import { describe, expect, it } from "vitest";
import { initialState, pause, skip, start, DEFAULT_DURATIONS as D } from "../engine";
import { inProgress } from "../live";

describe("timer in progress (mini bar and Today card)", () => {
  it("covers running, paused and a round waiting to start, not a fresh timer", () => {
    expect(inProgress(initialState())).toBe(false);
    const running = start(initialState(), 0);
    expect(inProgress(running)).toBe(true);
    expect(inProgress(pause(running, 1000))).toBe(true);
    const onBreak = skip(running, D, 1000);
    expect(inProgress(onBreak)).toBe(true);
    expect(inProgress(skip(onBreak, D, 2000))).toBe(true); // round 2 waiting for Start
  });
});
