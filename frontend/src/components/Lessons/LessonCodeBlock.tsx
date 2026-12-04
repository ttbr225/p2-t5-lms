/** @file Displays Java code with syntax colors, matching bracket colors, and line numbers. */

import { useEffect, useRef } from "react";
import Prism from "prismjs";
import "prismjs/components/prism-java";
import "prismjs/themes/prism.css";
import "prismjs/plugins/line-numbers/prism-line-numbers";
import "prismjs/plugins/line-numbers/prism-line-numbers.css";
import "prismjs/plugins/match-braces/prism-match-braces";
import "prismjs/plugins/match-braces/prism-match-braces.css";
import "../../styles/Lessons/LessonCodeBlock.css";

Prism.manual = true;

/** The Java source code and an optional display label. */
type LessonCodeBlockProps = { code: string; language?: string };

/**
 * Gives Prism control of one code element after React has created it.
 * The language label can change, but the registered grammar is Java.
 */
export default function LessonCodeBlock({
  code,
  language = "Java",
}: LessonCodeBlockProps) {
  const codeRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = codeRef.current;
    if (!element) return;
    element.textContent = code;
    Prism.highlightElement(element);
  }, [code]);

  return (
    <div className="lesson-code">
      <div className="lesson-code__header">
        <span className="lesson-code__language">{language}</span>
        <span className="lesson-code__label">Code example</span>
      </div>
      <pre className="language-java line-numbers match-braces rainbow-braces">
        <code ref={codeRef} className="language-java" />
      </pre>
    </div>
  );
}
