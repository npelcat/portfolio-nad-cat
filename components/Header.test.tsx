// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Header from "./Header";

// vi.mock is moved to the top of the file, so the shared value must be created with vi.hoisted.
const route = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => route.pathname,
}));

function renderOn(pathname: string) {
  route.pathname = pathname;
  render(<Header />);
}

function openMobileMenu() {
  fireEvent.click(screen.getByRole("button", { name: "Menu" }));
  return within(document.getElementById("mobile-menu") as HTMLElement);
}

function linkTargets(scope: Pick<typeof screen, "getAllByRole">) {
  return scope.getAllByRole("link").map((link) => link.getAttribute("href"));
}

// jsdom cannot load another page: stop the default navigation, keep our onClick.
const stopNavigation = (event: Event) => event.preventDefault();

describe("Header", () => {
  afterEach(() => {
    cleanup();
    document.removeEventListener("click", stopNavigation);
  });

  it("points every link to a page path, so they work from any page", () => {
    renderOn("/energie");
    const nav = within(screen.getByRole("navigation"));

    expect(linkTargets(nav)).toEqual([
      "/#home",
      "/#projects",
      "/#journey",
      "/#skills",
      "/#contact",
      "/energie",
      "/biodiversite",
    ]);
  });

  it("marks the live link as the current page on /energie only", () => {
    renderOn("/energie");

    const current = screen.getAllByRole("link", { current: "page" });

    expect(current.map((link) => link.textContent)).toEqual(["Live énergie"]);
  });

  it("marks the biodiversity link as the current page on /biodiversite only", () => {
    renderOn("/biodiversite");

    const current = screen.getAllByRole("link", { current: "page" });

    expect(current.map((link) => link.textContent)).toEqual(["Biodiversité"]);
  });

  it("marks no link as current on the home page", () => {
    renderOn("/");

    expect(screen.queryAllByRole("link", { current: "page" })).toHaveLength(0);
  });

  it("shows the same links in the mobile menu, inside the navigation", () => {
    renderOn("/energie");
    const menu = openMobileMenu();

    expect(
      screen
        .getByRole("navigation")
        .contains(document.getElementById("mobile-menu")),
    ).toBe(true);

    expect(linkTargets(menu)).toEqual([
      "/#projects",
      "/#journey",
      "/#skills",
      "/#contact",
      "/energie",
      "/biodiversite",
    ]);
    expect(menu.getByRole("link", { current: "page" }).textContent).toBe(
      "Live énergie",
    );
  });

  // The header stays mounted between pages, so the links must close the menu themselves.
  it.each(["Projets", "Live énergie", "Biodiversité"])(
    "closes the mobile menu after a click on '%s'",
    (name) => {
      document.addEventListener("click", stopNavigation);
      renderOn("/");
      const menu = openMobileMenu();

      fireEvent.click(menu.getByRole("link", { name }));

      expect(document.getElementById("mobile-menu")).toBeNull();
      expect(
        screen
          .getByRole("button", { name: "Menu" })
          .getAttribute("aria-expanded"),
      ).toBe("false");
    },
  );

  it("closes the mobile menu with Escape", () => {
    renderOn("/");
    openMobileMenu();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(document.getElementById("mobile-menu")).toBeNull();
  });
});
