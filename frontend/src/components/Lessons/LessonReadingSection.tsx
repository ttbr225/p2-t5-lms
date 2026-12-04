/** @file Displays optional lesson text and diagrams inside a collapsible section. */

import type { ReactNode } from 'react';
import CollapsibleLessonSection from './CollapsibleLessonSection';
import LessonContentRenderer from './LessonContentRenderer';

/** The section's heading, icon, and optional reading content. */
type LessonReadingSectionProps = {
  title: string;
  icon: ReactNode;
  content?: string;
};

/** Displays a reading section, or nothing when its content is missing or blank. */
export default function LessonReadingSection({
  title,
  icon,
  content,
}: LessonReadingSectionProps) {
  if (!content?.trim()) return null;

  return (
    <CollapsibleLessonSection title={title} icon={icon}>
      <LessonContentRenderer content={content} />
    </CollapsibleLessonSection>
  );
}
