import { useEffect, useRef } from "react";
import TraceDiagram from "./TraceDiagram.jsx";

export default function PipelineTrace({
  lesson,
  step,
  finished,
  hasNextLesson,
  playing,
  onStep,
  onTogglePlay,
  onNext,
  children,
}) {
  const current = lesson.trace[step];
  const timeline = useRef(null);
  const selectedStep = useRef(null);

  useEffect(() => {
    const track = timeline.current;
    const marker = selectedStep.current;
    const trackBounds = track.getBoundingClientRect();
    const markerBounds = marker.getBoundingClientRect();
    const inset = 8;
    if (markerBounds.left < trackBounds.left + inset) {
      track.scrollBy({ left: markerBounds.left - trackBounds.left - inset });
    } else if (markerBounds.right > trackBounds.right - inset) {
      track.scrollBy({ left: markerBounds.right - trackBounds.right + inset });
    }
  }, [step]);

  return (
    <div className="workgrid">
      <section className="panel visual" aria-labelledby="lesson-title">
        <header className="intro">
          <p className="eyebrow">{lesson.group}</p>
          <h1 id="lesson-title">{lesson.title}</h1>
          <p className="description">{lesson.description}</p>
        </header>
        <TraceDiagram
          label={lesson.view ?? "Pipeline trace"}
          stages={lesson.stages}
          current={current}
          previous={lesson.trace[step - 1]}
          step={step}
        />
        <div className="lesson-timeline">
          <div className="timeline-head">
            <h2 id="timeline-title">Lesson steps</h2>
            <div className="control-group">
              <button type="button" className="quiet" onClick={() => onStep(0)}>Reset</button>
              <button type="button" className="quiet" aria-pressed={playing} onClick={onTogglePlay}>
                {playing ? "Pause" : "Play"}
              </button>
            </div>
          </div>
          <div className="timeline" role="group" aria-labelledby="timeline-title" ref={timeline}>
            {lesson.trace.map(({ title }, index) => (
              <button
                className={index < step ? "segment past" : "segment"}
                type="button"
                key={index}
                ref={index === step ? selectedStep : undefined}
                aria-label={`Step ${index + 1}: ${title}`}
                aria-current={index === step ? "step" : undefined}
                title={title}
                onClick={() => onStep(index)}
              >
                <span>{index + 1}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
      <div className="lesson-details">
        <section className="panel step-panel" aria-labelledby="step-title">
          <div className="step-detail" aria-live="polite" aria-atomic="true">
            <p className="step-counter">Step {step + 1} of {lesson.trace.length}</p>
            <h2 id="step-title">{current.title}</h2>
            <p>{current.text}</p>
          </div>
          <div className="step-navigation">
            <button type="button" className="secondary" disabled={step === 0} onClick={() => onStep(step - 1)}>
              Back
            </button>
            <button type="button" className="primary" disabled={finished && !hasNextLesson} onClick={onNext}>
              <span>{finished ? "Next lesson" : "Next step"}</span><span aria-hidden="true">→</span>
            </button>
          </div>
        </section>
        {children}
      </div>
    </div>
  );
}
