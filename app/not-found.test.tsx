// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import NotFound from "./not-found";

describe("NotFound", () => {
  afterEach(cleanup);

  it("links back to the home page", () => {
    render(<NotFound />);

    const link = screen.getByRole("link", { name: "Retour à l'accueil" });

    expect(link.getAttribute("href")).toBe("/");
  });
});
