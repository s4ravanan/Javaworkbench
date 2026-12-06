import { useEffect, useLayoutEffect, useState } from "react";
import { readPreference, writePreference } from "./course.js";

const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");

export default function Header() {
  const [systemDark, setSystemDark] = useState(() => prefersDark.matches);
  const [theme, setTheme] = useState(() => readPreference("theme", null));
  const isDark = theme === "dark" || (theme !== "light" && systemDark);

  useEffect(() => {
    function updateTheme(event) {
      setSystemDark(event.matches);
    }
    prefersDark.addEventListener("change", updateTheme);
    return () => prefersDark.removeEventListener("change", updateTheme);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
  }, [isDark]);

  useEffect(() => {
    if (theme === "dark" || theme === "light") writePreference("theme", theme);
  }, [theme]);

  function toggleTheme() {
    setTheme(isDark ? "light" : "dark");
  }

  return (
    <header className="top">
      <a className="brand" href="./" aria-label="JavaWorkbench home">
        <span className="logo" aria-hidden="true">λ</span>
        <span>JavaWorkbench<small>Java learning lab</small></span>
      </a>
      <div className="top-right">
        <span className="version">Java 17+</span>
        <button className="quiet" type="button" aria-pressed={isDark} onClick={toggleTheme}>
          {isDark ? "Light mode" : "Dark mode"}
        </button>
      </div>
    </header>
  );
}
