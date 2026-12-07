import { useId, useLayoutEffect, useRef, useState } from "react";

const slope = 0.34;
const foreshortening = 0.76;
const platformHeight = 18;
const tileDepth = 23;
const tileGap = 5;
const defaultWidth = 960;
const faceAngle = Math.atan(slope) * 180 / Math.PI;
const phaseLabels = {
  intermediate: "Intermediate operation",
  terminal: "Terminal operation",
};

function project(length, depth, elevation = 0) {
  return [length - depth * foreshortening, (length + depth) * slope - elevation];
}

function tokenText(value) {
  return Array.isArray(value) ? `[${value.join(", ")}]` : String(value);
}

function Prism({ length, depth, height }) {
  const backLeft = project(0, 0);
  const backRight = project(length, 0);
  const frontRight = project(length, depth);
  const frontLeft = project(0, depth);
  const bottom = ([x, y]) => [x, y + height];

  return (
    <>
      <polygon className="prism-front" points={[frontLeft, frontRight, bottom(frontRight), bottom(frontLeft)].join(" ")} />
      <polygon className="prism-end" points={[backRight, frontRight, bottom(frontRight), bottom(backRight)].join(" ")} />
      <polygon className="prism-top" points={[backLeft, backRight, frontRight, frontLeft].join(" ")} />
    </>
  );
}

function ValueTiles({ labels, length, depth }) {
  const rowWidth = length - 10;
  const rows = [{ width: 0, tiles: [] }];
  for (const label of labels) {
    const width = Math.min(rowWidth, Math.max(27, label.length * 7.3 + 17));
    let row = rows[rows.length - 1];
    if (row.tiles.length && row.width + tileGap + width > rowWidth) {
      row = { width: 0, tiles: [] };
      rows.push(row);
    }
    const offset = row.tiles.length ? row.width + tileGap : 0;
    row.tiles.push({ label, width, offset });
    row.width = offset + width;
  }

  if (labels.length === 0) {
    const [x, y] = project((length - 32) / 2, (depth - tileDepth) / 2);
    return (
      <g className="trace-vacancy" transform={`translate(${x} ${y})`}>
        <Prism length={32} depth={tileDepth} height={0} />
      </g>
    );
  }

  const rowGaps = (rows.length - 1) * tileGap;
  const valueDepth = Math.min(tileDepth, (depth - rowGaps - 8) / rows.length);
  const frontInset = (depth - rows.length * valueDepth - rowGaps) / 2;
  return rows.map(({ tiles, width }, rowIndex) => tiles.map(tile => {
    const [x, y] = project((length - width) / 2 + tile.offset, frontInset + rowIndex * (valueDepth + tileGap), 4);
    const [labelX, labelY] = project(tile.width / 2, valueDepth / 2);
    const textLength = tile.label.length * 7.2 > tile.width - 7 ? tile.width - 7 : undefined;
    return (
      <g className="trace-tile" key={`${rowIndex}-${tile.offset}`} transform={`translate(${x} ${y})`}>
        <Prism length={tile.width} depth={valueDepth} height={4} />
        <text
          transform={`translate(${labelX} ${labelY}) rotate(${faceAngle})`}
          dominantBaseline="central"
          textLength={textLength}
          lengthAdjust={textLength ? "spacingAndGlyphs" : undefined}
          style={{ fontSize: Math.min(13, valueDepth * 0.65) }}
        >{tile.label}</text>
      </g>
    );
  }));
}

function TraceStage({ stage, length, depth, captionInset, stacked, active }) {
  const { label, detail, phase, x, y, labels, note } = stage;
  const [noteX, noteY] = project(length / 2, depth);
  const labelX = stacked ? captionInset - x : noteX + depth * foreshortening / 2;
  const labelY = stacked ? 16 : -26;

  return (
    <g className="trace-stage" data-active={active} data-phase={phase} transform={`translate(${x} ${y})`}>
      <g className="trace-platform" transform={active ? "translate(0 -6)" : undefined}>
        <Prism length={length} depth={depth} height={platformHeight} />
        <ValueTiles labels={labels} length={length} depth={depth} />
        {note && (
          <text className="trace-note" dominantBaseline="central" transform={`translate(${noteX} ${noteY + platformHeight / 2}) rotate(${faceAngle})`}>
            {note}
          </text>
        )}
      </g>
      <g className="trace-caption" textAnchor={stacked ? "start" : "middle"} transform={`translate(${labelX} ${labelY})`}>
        {phaseLabels[phase] && <text className="trace-phase" y="-19">{phaseLabels[phase]}</text>}
        <text className="trace-label">{label}</text>
        <text className="trace-type" y="18">{detail}</text>
      </g>
    </g>
  );
}

function TraceArrow({ from, to, flowing, step, stream, stacked }) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const distance = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  const tip = distance - 8;
  const streamX = (from[0] + to[0]) / 2 - (stacked ? 39 : 20);
  const streamY = (from[1] + to[1]) / 2 + (stacked ? 5 : 45);

  return (
    <g className="trace-arrow" data-flowing={flowing}>
      <g transform={`translate(${from.join(" ")}) rotate(${angle})`}>
        <path d={`M8 0H${tip}m-7 -5 7 5 -7 5`} />
        {flowing && <circle key={step} cx="8" cy="0" r="4.5" style={{ "--travel": `${tip - 10}px` }} />}
      </g>
      {stream && <text className="trace-stream" x={streamX} y={streamY}>stream()</text>}
    </g>
  );
}

export default function TraceDiagram({ label, stages, current, previous, step }) {
  const board = useRef(null);
  const [width, setWidth] = useState(defaultWidth);

  useLayoutEffect(() => {
    const element = board.current;
    const measure = () => setWidth(element.clientWidth || defaultWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={board} className="trace-board" role="group" aria-label={label}>
      <TraceArtwork stages={stages} current={current} previous={previous} step={step} width={width} />
    </div>
  );
}

export function TraceArtwork({ stages, current, previous, step, width = defaultWidth, title = current.title, standaloneStyle }) {
  const titleId = useId();
  const descriptionId = useId();
  const gridId = useId();
  const fadeId = useId();
  const maskId = useId();

  const stacked = width < (stages.length === 4 ? 680 : 610);
  const inset = stacked ? 20 : 26;
  const gap = 28;
  const slot = (width - inset * 2) / stages.length;
  const depth = stacked ? 68 : Math.max(67, Math.min(slot * 0.34, 92));
  const length = stacked ? Math.min(width * 0.37, 190) : slot - gap - depth * foreshortening;
  const spacing = stacked ? 124 : slot * slope;
  const stackedMargin = Math.max(0, (width - 424) / 2);
  const nodes = stages.map((stage, index) => ({
    ...stage,
    x: stacked ? width - stackedMargin - inset - length : inset + gap / 2 + depth * foreshortening + index * slot,
    y: (stacked ? 35 : 110) + index * spacing,
    labels: current.columns[index].map(tokenText),
    note: current.notes?.[index],
  }));
  const height = Math.ceil(nodes.at(-1).y + (length + depth) * slope + platformHeight + (stacked ? 30 : 70));
  const description = nodes.map(({ label, detail, phase, labels, note }, index) => {
    const values = [labels.join(", "), note].filter(Boolean).join(". ") || "empty";
    const labelDetails = [phaseLabels[phase], detail, phase === "source" ? "creates a stream with stream()" : null].filter(Boolean).join(", ");
    return `${label} (${labelDetails})${index === current.active ? ", active" : ""}: ${values}.`;
  }).join(" ");

  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={titleId} aria-describedby={descriptionId}>
      <title id={titleId}>{title}</title>
      <desc id={descriptionId}>{description}</desc>
      {standaloneStyle && <style>{standaloneStyle}</style>}
      <defs>
        <pattern id={gridId} width="34" height="34" patternUnits="userSpaceOnUse" patternTransform={`matrix(1 ${slope} ${-foreshortening} ${slope} 0 0)`}>
          <path className="trace-grid-line" d="M34 0H0V34" />
        </pattern>
        <radialGradient id={fadeId}>
          <stop offset="35%" stopColor="white" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id={maskId}><rect width={width} height={height} fill={`url(#${fadeId})`} /></mask>
      </defs>
      <g aria-hidden="true">
        {standaloneStyle && <rect className="trace-background" width={width} height={height} />}
        <rect width={width} height={height} fill={`url(#${gridId})`} mask={`url(#${maskId})`} />
        {nodes.slice(0, -1).map((node, index) => {
          const next = nodes[index + 1];
          const isIncoming = current.active === index + 1;
          const updatesResult = current.active === index && next.labels.length > 0 && current.result !== previous?.result;
          const [exitX, exitY] = project(length, stacked ? 0 : depth / 2, stacked ? -platformHeight : 0);
          const [entryX, entryY] = project(stacked ? length : 0, stacked ? 0 : depth / 2);
          return (
            <TraceArrow
              key={node.label}
              from={[node.x + exitX, node.y + exitY]}
              to={[next.x + entryX, next.y + entryY]}
              flowing={node.labels.length > 0 && (isIncoming || updatesResult)}
              stream={node.phase === "source"}
              stacked={stacked}
              step={step}
            />
          );
        })}
        {nodes.map((stage, index) => (
          <TraceStage
            key={stage.label}
            stage={stage}
            length={length}
            depth={depth}
            captionInset={stackedMargin + 16}
            stacked={stacked}
            active={index === current.active}
          />
        ))}
      </g>
    </svg>
  );
}
