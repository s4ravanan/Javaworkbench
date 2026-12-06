import { useState } from "react";

const className = "JavaWorkbenchExample";
const fileName = `${className}.java`;

function javaSource(code) {
  const imports = code.some(line => line.startsWith("Function"))
    ? "import java.util.function.Function;"
    : "import java.util.List;";

  return [
    imports,
    "",
    `public class ${className} {`,
    "    public static void main(String[] args) {",
    ...code.map(line => `        ${line}`),
    "        System.out.println(result);",
    "    }",
    "}",
    "",
  ].join("\n");
}

async function copySource(source, button) {
  try {
    await navigator.clipboard.writeText(source);
    return true;
  } catch {
    // Fall back to a temporary selection if the Clipboard API is unavailable.
  }

  if (!button.isConnected) return false;

  const field = document.createElement("textarea");
  field.value = source;
  field.style.cssText = "position:fixed;top:0;left:0;opacity:0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    button.focus();
  }
}

export default function JavaExample({ code, activeLine }) {
  const [copyStatus, setCopyStatus] = useState("");
  const source = javaSource(code);

  async function handleCopy(event) {
    const copied = await copySource(source, event.currentTarget);
    setCopyStatus(copied ? "Copied" : "Use Download .java");
  }

  return (
    <section className="panel code-panel" aria-labelledby="code-title">
      <div className="panel-head">
        <h2 id="code-title">Java example</h2>
        <button className="quiet" type="button" onClick={handleCopy}>Copy</button>
      </div>
      <pre className="editor"><code>
        {code.map((line, index) => (
          <span
            className={index === activeLine ? "code-line active" : "code-line"}
            aria-current={index === activeLine ? "true" : undefined}
            key={index}
          >
            <span className="line-no" aria-hidden="true">{index + 1}</span>
            <span>{line}</span>
          </span>
        ))}
      </code></pre>
      <div className="code-footer">
        <a className="download" download={fileName} href={`data:text/plain;charset=utf-8,${encodeURIComponent(source)}`}>
          Download .java
        </a>
        <span role="status">{copyStatus}</span>
      </div>
    </section>
  );
}
