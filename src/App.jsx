import { useCallback, useEffect, useRef, useState } from "react";
import CourseOutline from "./CourseOutline.jsx";
import Header from "./Header.jsx";
import JavaExample from "./JavaExample.jsx";
import KnowledgeCheck from "./KnowledgeCheck.jsx";
import PipelineTrace from "./PipelineTrace.jsx";
import { lessonHash, readPosition, readProgress, replaceHash, writePreference } from "./course.js";
import { lessons } from "./lessons.js";

const playbackDelay = 1350;

function CurrentResult({ result, finished }) {
  let status = result === null ? "Pending" : "In progress";
  if (finished) status = "Final";

  return (
    <section className="panel output-panel" aria-labelledby="output-title">
      <div className="panel-head">
        <h2 id="output-title">Current result</h2>
        <span className="output-status">{status}</span>
      </div>
      <pre>{result ?? "Awaiting result"}</pre>
    </section>
  );
}

export default function App() {
  const [{ lesson, step }, setPosition] = useState(readPosition);
  const [completed, setCompleted] = useState(() => readProgress(lesson, step));
  const [playing, setPlaying] = useState(false);
  const [answers, setAnswers] = useState({});
  const workspace = useRef(null);

  const current = lesson.trace[step];
  const finished = step === lesson.trace.length - 1;
  const nextLesson = lessons[lessons.indexOf(lesson) + 1];

  const showStep = useCallback((entry, index, autoplay = false) => {
    const isLastStep = index === entry.trace.length - 1;
    replaceHash(entry, index);
    setPosition({ lesson: entry, step: index });
    setPlaying(autoplay && !isLastStep);

    if (isLastStep) {
      setCompleted(previous => previous.has(entry.id) ? previous : new Set([...previous, entry.id]));
    }
  }, []);

  useEffect(() => {
    function followHash() {
      const position = readPosition();
      showStep(position.lesson, position.step);
    }
    window.addEventListener("hashchange", followHash);
    followHash();
    return () => window.removeEventListener("hashchange", followHash);
  }, [showStep]);

  useEffect(() => {
    document.title = `${lesson.title} · JavaWorkbench`;
  }, [lesson]);

  useEffect(() => {
    writePreference("complete", [...completed]);
  }, [completed]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => showStep(lesson, step + 1, true), playbackDelay);
    return () => window.clearTimeout(timer);
  }, [lesson, step, playing, showStep]);

  function focusWorkspace(event) {
    event?.preventDefault();
    workspace.current.focus();
  }

  function togglePlay() {
    if (finished) showStep(lesson, 0, true);
    else setPlaying(!playing);
  }

  function advance() {
    if (!finished) {
      showStep(lesson, step + 1);
    } else if (nextLesson) {
      window.location.hash = lessonHash(nextLesson);
      focusWorkspace();
    }
  }

  function selectAnswer(answer) {
    setAnswers(previous => ({ ...previous, [lesson.id]: answer }));
  }

  return (
    <>
      <a className="skip" href="#workspace" onClick={focusWorkspace}>Skip to lesson</a>
      <Header />
      <div className="layout">
        <CourseOutline currentLesson={lesson} completed={completed} />
        <main id="workspace" ref={workspace} tabIndex={-1}>
          <div className="intro">
            <p className="eyebrow">{lesson.group}</p>
            <h1>{lesson.title}</h1>
            <p className="description">{lesson.description}</p>
          </div>
          <div className="workgrid">
            <PipelineTrace
              key={lesson.id}
              lesson={lesson}
              step={step}
              finished={finished}
              hasNextLesson={Boolean(nextLesson)}
              playing={playing}
              onStep={index => showStep(lesson, index)}
              onTogglePlay={togglePlay}
              onNext={advance}
            />
            <div className="code-column">
              <JavaExample key={lesson.id} code={lesson.code} activeLine={current.line} />
              <CurrentResult result={current.result} finished={finished} />
            </div>
          </div>
          <KnowledgeCheck quiz={lesson.quiz} answer={answers[lesson.id]} onAnswer={selectAnswer} />
        </main>
      </div>
    </>
  );
}
