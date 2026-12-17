"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun, Menu, X } from "lucide-react";
import { useTheme } from "next-themes";
import { PROFILE } from "@/content/profile";

// "/#..." so the links also work from other pages than the home page.
const navItems = [
  { name: "Projets", href: "/#projects" },
  { name: "Parcours", href: "/#journey" },
  { name: "Compétences", href: "/#skills" },
  { name: "Contact", href: "/#contact" },
];

// Pages of their own, not sections of the home page.
const pages = [
  { name: "Live énergie", href: "/energie", isLive: true },
  { name: "Biodiversité", href: "/biodiversite", isLive: false },
];

export default function Header() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    };
    if (isMobileMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isMobileMenuOpen]);

  // resolvedTheme is the theme really shown, even when the setting is "system".
  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  // The header lives in the layout and stays mounted between pages,
  // so every link closes the mobile menu itself.
  const closeMenu = () => setIsMobileMenuOpen(false);

  const pageLinks = (className: string) =>
    pages.map((page) => (
      <Link
        key={page.href}
        href={page.href}
        aria-current={pathname === page.href ? "page" : undefined}
        onClick={closeMenu}
        className={`flex items-center gap-2 aria-[current=page]:text-fg ${className}`}
      >
        {page.isLive && (
          <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
        )}
        {page.name}
      </Link>
    ));

  // Both icons are rendered and CSS shows the right one, so server and client HTML match.
  const themeButton = (
    <button
      onClick={toggleTheme}
      className="rounded-md p-2 text-fg-muted transition-colors hover:text-fg"
      aria-label="Changer de thème"
    >
      <Moon className="h-4 w-4 dark:hidden" aria-hidden="true" />
      <Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
    </button>
  );

  return (
    <header
      ref={menuRef}
      className={`fixed top-0 z-50 w-full border-b transition-colors duration-300 ${
        isScrolled || isMobileMenuOpen
          ? "border-line bg-bg/85 backdrop-blur-md"
          : "border-transparent"
      }`}
    >
      {/* One nav for both menus, so screen readers find the mobile links in the navigation landmark too. */}
      <nav>
        <div className="container-page flex h-16 items-center justify-between">
          <Link
            href="/#home"
            onClick={closeMenu}
            className="font-medium tracking-tight"
          >
            {PROFILE.name}
          </Link>

          <div className="hidden items-center gap-8 lg:flex">
            {navItems.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="text-sm text-fg-muted transition-colors hover:text-fg"
              >
                {item.name}
              </Link>
            ))}
            {pageLinks("text-sm text-fg-muted transition-colors hover:text-fg")}
            {themeButton}
          </div>

          <div className="flex items-center gap-1 lg:hidden">
            {themeButton}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="rounded-md p-2 text-fg-muted transition-colors hover:text-fg"
              aria-label="Menu"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-menu"
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div id="mobile-menu" className="container-page pb-4 lg:hidden">
            {navItems.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                onClick={closeMenu}
                className="block border-b border-line py-3 text-fg-muted transition-colors hover:text-fg"
              >
                {item.name}
              </Link>
            ))}
            {pageLinks(
              "border-b border-line py-3 text-fg-muted transition-colors last:border-b-0 hover:text-fg",
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
