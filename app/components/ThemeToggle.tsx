"use client";

export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    localStorage.setItem("theme", next);
  }
  return (
    <button onClick={toggle} className="btn-quiet" aria-label="Switch between light and dark theme">
      ◐<span className="hidden sm:inline"> Theme</span>
    </button>
  );
}
