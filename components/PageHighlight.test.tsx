// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BIODIVERSITY_HIGHLIGHT } from "@/content/biodiversity";
import { ENERGY_HIGHLIGHT } from "@/content/energy";
import PageHighlight from "./PageHighlight";

function isPulsing(container: HTMLElement) {
  return container.querySelector("span[aria-hidden]")?.classList.contains("animate-pulse-dot");
}

describe("PageHighlight", () => {
  afterEach(cleanup);

  it("links to the live energy page", () => {
    render(<PageHighlight {...ENERGY_HIGHLIGHT} />);

    const link = screen.getByRole("link", { name: "Voir le live" });

    expect(link.getAttribute("href")).toBe("/energie");
  });

  // getBy* throws when the element is missing, so no extra assertion is needed.
  it("shows the badge and the title", () => {
    render(<PageHighlight {...ENERGY_HIGHLIGHT} />);

    screen.getByText("En direct");
    screen.getByRole("heading", { name: "Électricité en France, en direct" });
  });

  it("links to the biodiversity page", () => {
    render(<PageHighlight {...BIODIVERSITY_HIGHLIGHT} />);

    const link = screen.getByRole("link", { name: "Voir les espèces" });

    expect(link.getAttribute("href")).toBe("/biodiversite");
  });

  it("makes the dot pulse only for a live page", () => {
    const live = render(<PageHighlight {...ENERGY_HIGHLIGHT} />);
    expect(isPulsing(live.container)).toBe(true);
    cleanup();

    const notLive = render(<PageHighlight {...BIODIVERSITY_HIGHLIGHT} />);
    expect(isPulsing(notLive.container)).toBe(false);
  });
});
