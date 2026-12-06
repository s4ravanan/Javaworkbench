export default function KnowledgeCheck({ quiz, answer, onAnswer }) {
  const { question, options, correct, explanation } = quiz;
  const result = answer === correct ? "correct" : "wrong";
  const feedback = result === "correct" ? explanation : "Try another answer.";

  return (
    <section className="panel check" aria-labelledby="check-title">
      <div>
        <p className="eyebrow">Knowledge check</p>
        <h2 id="check-title">{question}</h2>
        <p className="feedback" role="status">{answer !== undefined && feedback}</p>
      </div>
      <div className="answers">
        {options.map((option, index) => (
          <button
            type="button"
            key={option}
            aria-pressed={index === answer}
            data-result={index === answer ? result : undefined}
            onClick={() => onAnswer(index)}
          >
            {option}
          </button>
        ))}
      </div>
    </section>
  );
}
