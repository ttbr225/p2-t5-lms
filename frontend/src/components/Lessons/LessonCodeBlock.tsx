/**
 * @file Displays lesson code with language-specific colors, line numbers,
 * and matching bracket colors where Prism recognizes bracket punctuation.
 */

import { useEffect, useRef } from "react";
import Prism from "prismjs";
import type { LessonCodeLanguage } from "../../interfaces/Lessons/LessonCodeLanguage";

// Load shared rules first, followed by the languages that use them.
import "prismjs/components/prism-markup";
import "prismjs/components/prism-css";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-java";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import "prismjs/components/prism-csharp";
import "prismjs/components/prism-python";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-nasm";
import "prismjs/components/prism-sql";

import "prismjs/themes/prism.css";
import "prismjs/plugins/line-numbers/prism-line-numbers";
import "prismjs/plugins/line-numbers/prism-line-numbers.css";
import "prismjs/plugins/match-braces/prism-match-braces";
import "prismjs/plugins/match-braces/prism-match-braces.css";
import "../../styles/Lessons/LessonCodeBlock.css";

Prism.manual = true;

/** Maps the stored language ID to a readable label above the example. */
const languageLabels: Record<LessonCodeLanguage, string> = {
  java: "Java",
  c: "C",
  cpp: "C++",
  csharp: "C#",
  python: "Python",
  javascript: "JavaScript",
  typescript: "TypeScript",
  html: "HTML",
  css: "CSS",
  nasm: "x86 Assembly (NASM)",
  sql: "SQL",
};

/** Source code and its language. Existing lessons default to Java. */
type LessonCodeBlockProps = {
  code: string;
  language?: LessonCodeLanguage;
};

/**
 * Highlights one code element after React creates or updates it.
 * Unknown language values from future API data display as plain text.
 * HTML examples are displayed as text rather than inserted as live HTML.
 */
export default function LessonCodeBlock({
  code,
  language = "java",
}: LessonCodeBlockProps) {
  const codeRef = useRef<HTMLElement>(null);
  const selectedLanguage = Object.hasOwn(languageLabels, language)
    ? language
    : "text";
  const label =
    selectedLanguage === "text"
      ? "Plain text"
      : languageLabels[selectedLanguage];

  useEffect(() => {
    const element = codeRef.current;
    if (!element) return;

    // Replace the previous tokens and line numbers before highlighting again.
    element.textContent = code;
    Prism.highlightElement(element);
  }, [code, selectedLanguage]);

  return (
    <div className="lesson-code">
      <div className="lesson-code__header">
        <span className="lesson-code__language">{label}</span>
        <span className="lesson-code__label">Code example</span>
      </div>
      <pre
        className={`language-${selectedLanguage} line-numbers match-braces rainbow-braces`}
      >
        <code ref={codeRef} className={`language-${selectedLanguage}`} />
      </pre>
    </div>
  );
}
