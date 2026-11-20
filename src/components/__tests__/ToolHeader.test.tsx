import { describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { ToolHeader } from "../ToolHeader";
import { tools } from "@/tools";
import { getItem, setItem } from "@/lib/storage";

// The header's back button is a router Link; a plain anchor is enough here.
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...p }: { children: React.ReactNode; to: string }) => (
    <a href={to} {...p}>
      {children}
    </a>
  ),
}));

const tool = tools[0]!;

describe("bulb tip", () => {
  it("every tool has a three-part tip", () => {
    for (const t of tools) {
      expect(t.tip.title && t.tip.origin && t.tip.body).toBeTruthy();
      expect(t.id).not.toContain("/");
    }
  });

  it("opens by itself on the first visit and remembers it was seen", async () => {
    render(<ToolHeader tool={tool} />);
    expect(await screen.findByRole("dialog", { name: tool.tip.title })).toBeInTheDocument();
    expect(screen.getByText(tool.tip.origin)).toBeInTheDocument();
    await waitFor(async () => expect(await getItem("app", `tipSeen:${tool.id}`)).toBe(true));
  });

  it("stays closed once seen, and toggles from the bulb", async () => {
    await setItem("app", `tipSeen:${tool.id}`, true);
    render(<ToolHeader tool={tool} />);
    const bulb = screen.getByRole("button", { name: "About this technique" });
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(bulb).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(bulb);
    expect(bulb).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Close tip" })).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(bulb).toHaveFocus();

    fireEvent.click(bulb);
    fireEvent.click(screen.getByRole("button", { name: "Close tip" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(bulb);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
