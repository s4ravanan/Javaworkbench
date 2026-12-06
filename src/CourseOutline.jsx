import { lessonHash } from "./course.js";
import { lessons } from "./lessons.js";

const groups = new Map();
for (const lesson of lessons) {
  if (!groups.has(lesson.group)) groups.set(lesson.group, []);
  groups.get(lesson.group).push(lesson);
}

export default function CourseOutline({ currentLesson, completed }) {
  return (
    <aside className="sidebar">
      <div className="course">
        <strong>Course outline</strong>
        <span>{completed.size} of {lessons.length} complete</span>
        <progress aria-label="Course progress" value={completed.size} max={lessons.length} />
      </div>
      <nav aria-label="Lessons">
        {Array.from(groups, ([group, entries]) => (
          <div className="nav-group" key={group}>
            <h2>{group}</h2>
            {entries.map(lesson => {
              const isComplete = completed.has(lesson.id);
              return (
                <a
                  className="nav-item"
                  key={lesson.id}
                  href={lessonHash(lesson)}
                  aria-current={lesson === currentLesson ? "page" : undefined}
                  aria-label={isComplete ? `${lesson.nav}, completed` : undefined}
                >
                  {lesson.nav}
                  {isComplete && <span className="complete" aria-hidden="true">✓</span>}
                </a>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
