// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import LiveEnergyHighlight from "./LiveEnergyHighlight";

describe("LiveEnergyHighlight", () => {
  afterEach(cleanup);

  it("links to the live energy page", () => {
    render(<LiveEnergyHighlight />);

    const link = screen.getByRole("link", { name: "Voir le live" });

    expect(link.getAttribute("href")).toBe("/energie");
  });

  // getBy* throws when the element is missing, so no extra assertion is needed.
  it("shows the badge and the title", () => {
    render(<LiveEnergyHighlight />);

    screen.getByText("En direct");
    screen.getByRole("heading", { name: "Électricité en France, en direct" });
  });
});
