function tokenText(value) {
  return Array.isArray(value) ? `[${value.join(", ")}]` : String(value);
}

export default function PipelineTrace({
  lesson,
  step,
  finished,
  hasNextLesson,
  playing,
  onStep,
  onTogglePlay,
  onNext,
}) {
  const current = lesson.trace[step];

  return (
    <section className="panel visual" aria-labelledby="visual-title">
      <div className="panel-head">
        <h2 id="visual-title">{lesson.view ?? "Pipeline trace"}</h2>
        <span className="step-counter">{step + 1} / {lesson.trace.length}</span>
      </div>
      <div className="diagram" style={{ "--columns": lesson.stages.length }}>
        {lesson.stages.map(({ label, detail }, stageIndex) => {
          const values = current.columns[stageIndex];
          return (
            <div className={stageIndex === current.active ? "stage active" : "stage"} key={label}>
              <strong>{label}</strong>
              <small>{detail}</small>
              <div className="tokens" key={step}>
                {values.length === 0
                  ? <span className="empty">–</span>
                  : values.map((value, index) => (
                    <span className="token" key={index}>{tokenText(value)}</span>
                  ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="timeline" role="group" aria-label="Jump to a step">
        {lesson.trace.map(({ title }, index) => (
          <button
            className={index < step ? "segment past" : "segment"}
            type="button"
            key={index}
            aria-label={`Step ${index + 1}: ${title}`}
            aria-current={index === step ? "step" : undefined}
            title={title}
            onClick={() => onStep(index)}
          />
        ))}
      </div>
      <div className="step-detail" aria-live="polite" aria-atomic="true">
        <h3>{current.title}</h3>
        <p>{current.text}</p>
      </div>
      <div className="controls">
        <div className="control-group">
          <button type="button" className="quiet" onClick={() => onStep(0)}>Reset</button>
          <button type="button" className="quiet" aria-pressed={playing} onClick={onTogglePlay}>
            {playing ? "Pause" : "Play"}
          </button>
        </div>
        <div className="control-group">
          <button type="button" className="secondary" disabled={step === 0} onClick={() => onStep(step - 1)}>
            Back
          </button>
          <button type="button" className="primary" disabled={finished && !hasNextLesson} onClick={onNext}>
            {finished ? "Next lesson" : "Next step"}
          </button>
        </div>
      </div>
    </section>
  );
}
