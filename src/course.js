import { lessons } from "./lessons.js";

const lessonsById = new Map(lessons.map(lesson => [lesson.id, lesson]));

export function lessonHash(lesson, step = 0) {
  return `#/${lesson.id}/${step + 1}`;
}

export function readPosition() {
  const [, id, step] = window.location.hash.split("/");
  const lesson = lessonsById.get(id) ?? lessons[0];
  const index = /^\d+$/.test(step ?? "") ? Number(step) - 1 : 0;
  return { lesson, step: Math.max(0, Math.min(index, lesson.trace.length - 1)) };
}

export function replaceHash(lesson, step) {
  const hash = lessonHash(lesson, step);
  if (window.location.hash === hash) return;

  try {
    window.history.replaceState(null, "", hash);
  } catch {
    window.location.replace(hash);
  }
}

export function readPreference(key, fallback) {
  try {
    const saved = localStorage.getItem(`javaworkbench:${key}`) ??
      localStorage.getItem(`streambench:${key}`);
    return JSON.parse(saved) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writePreference(key, value) {
  try {
    localStorage.setItem(`javaworkbench:${key}`, JSON.stringify(value));
  } catch {
    // Progress and preferences remain available for the current session.
  }
}

export function readProgress(lesson, step) {
  const saved = readPreference("complete", []);
  const completed = new Set(Array.isArray(saved) ? saved.filter(id => lessonsById.has(id)) : []);
  if (step === lesson.trace.length - 1) completed.add(lesson.id);
  return completed;
}
