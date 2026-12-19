// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BIODIVERSITY_BUILD } from "@/content/biodiversity";
import { ENERGY_BUILD } from "@/content/energy";
import HowItIsBuilt from "./HowItIsBuilt";

describe("HowItIsBuilt", () => {
  afterEach(cleanup);

  it("shows the title as a level 2 heading", () => {
    render(<HowItIsBuilt {...ENERGY_BUILD} />);

    screen.getByRole("heading", { level: 2, name: "Comment c'est construit" });
  });

  it("shows one item per point, with its label and text", () => {
    render(<HowItIsBuilt {...ENERGY_BUILD} />);

    expect(screen.getAllByRole("listitem")).toHaveLength(ENERGY_BUILD.points.length);
    for (const point of ENERGY_BUILD.points) {
      screen.getByText(point.label);
      screen.getByText(point.text);
    }
  });

  it("links the biodiversity page to the code on GitHub", () => {
    render(<HowItIsBuilt {...BIODIVERSITY_BUILD} />);

    const link = screen.getByRole("link", { name: "Voir le code sur GitHub" });

    expect(link.getAttribute("href")).toBe("https://github.com/npelcat/portfolio-nad-cat");
  });

  it("links to the code on GitHub in a new tab", () => {
    render(<HowItIsBuilt {...ENERGY_BUILD} />);

    const link = screen.getByRole("link", { name: "Voir le code sur GitHub" });

    expect(link.getAttribute("href")).toBe("https://github.com/npelcat/portfolio-nad-cat");
    expect(link.getAttribute("target")).toBe("_blank");
  });
});
