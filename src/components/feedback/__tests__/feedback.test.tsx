import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { BrushCheck, RollingNumber, useRise } from "..";
import { saveStored } from "@/lib/storage";
import { HAPTICS, settleDelay, useHaptic, vibrate } from "@/lib/feedback";

describe("RollingNumber", () => {
  it("doesn't move on first render, then rolls up or down with the change", () => {
    const { container, rerender } = render(<RollingNumber value={3} />);
    const inner = () => container.querySelector("span > span")!;
    expect(inner().className).toBe("");
    rerender(<RollingNumber value={4} />);
    expect(inner()).toHaveTextContent("4");
    expect(inner()).toHaveClass("fb-roll-up");
    rerender(<RollingNumber value={2} />);
    expect(inner()).toHaveClass("fb-roll-down");
  });
});

describe("useRise", () => {
  it("counts only rises after the first render", () => {
    const { result, rerender } = renderHook(({ v }) => useRise(v), { initialProps: { v: 5 } });
    expect(result.current).toBe(0);
    rerender({ v: 5 });
    rerender({ v: 4 });
    expect(result.current).toBe(0);
    rerender({ v: 6 });
    expect(result.current).toBe(1);
  });
});

describe("BrushCheck", () => {
  it("is a real, labelled checkbox", () => {
    const onChange = vi.fn();
    render(<BrushCheck checked={false} onChange={onChange} aria-label="Read chapter 3: done" />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Read chapter 3: done" }));
    expect(onChange).toHaveBeenCalledOnce();
  });
});

describe("haptics", () => {
  it("vibrates with the kind's pattern, and never throws", () => {
    const spy = vi.fn(() => {
      throw new Error("blocked");
    });
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: spy });
    expect(() => vibrate("success")).not.toThrow();
    expect(spy).toHaveBeenCalledWith(HAPTICS.success);
  });

  it("respects the Vibrate on actions setting", async () => {
    const spy = vi.fn();
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: spy });
    await act(() => saveStored("app", "haptics", false));
    const { result } = renderHook(() => useHaptic());
    await waitFor(() => {
      result.current("tick");
      expect(spy).not.toHaveBeenCalled();
    });
    await act(() => saveStored("app", "haptics", true));
    await waitFor(() => {
      result.current("tick");
      expect(spy).toHaveBeenCalledWith(HAPTICS.tick);
    });
  });

  it("skips the settle delay when the phone asks for less motion", () => {
    expect(settleDelay(700)).toBe(700);
    const mm = window.matchMedia;
    window.matchMedia = ((q: string) => ({ ...mm(q), matches: true })) as typeof mm;
    expect(settleDelay(700)).toBe(0);
    window.matchMedia = mm;
  });
});
