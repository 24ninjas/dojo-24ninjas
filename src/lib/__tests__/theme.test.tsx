import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { setTheme, useThemeSync } from "../theme";

afterEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

describe("theme", () => {
  it("follows the phone's setting while the student hasn't chosen", () => {
    let dark = false;
    const handlers: (() => void)[] = [];
    vi.spyOn(window, "matchMedia").mockImplementation(
      (q: string) =>
        ({
          get matches() {
            return dark;
          },
          media: q,
          addEventListener: (_: string, h: () => void) => handlers.push(h),
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    renderHook(() => useThemeSync());
    dark = true;
    handlers.forEach((h) => h());
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    setTheme("light"); // an explicit choice wins over the phone
    handlers.forEach((h) => h());
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
