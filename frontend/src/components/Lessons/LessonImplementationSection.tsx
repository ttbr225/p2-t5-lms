/**
 * @file Displays the implementation explanation and code example
 * inside a collapsible lesson section.
 */

import { LuCode } from "react-icons/lu";
import type { Lesson } from "../../interfaces/Lessons/Lesson";
import CollapsibleLessonSection from "./CollapsibleLessonSection";
import LessonContentRenderer from "./LessonContentRenderer";
import LessonCodeBlock from "./LessonCodeBlock";

/** Reuses the implementation field's type from the Lesson definition. */
type LessonImplementationSectionProps = {
  implementation: Lesson["implementation"];
};

/**
 * Displays an implementation section when implementation data exists.
 * Returns nothing when the lesson has no implementation.
 */
export default function LessonImplementationSection({
  implementation,
}: LessonImplementationSectionProps) {
  if (!implementation) return null;

  return (
    <CollapsibleLessonSection title="Implementation" icon={<LuCode />}>
      <div className="lesson-implementation-intro">
        <LessonContentRenderer content={implementation.description} />
      </div>

      <LessonCodeBlock
        code={implementation.code}
        language={implementation.language}
      />
    </CollapsibleLessonSection>
  );
}
