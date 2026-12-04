/**
 * @file Turns lesson text into paragraphs and standalone diagrams.
 * Marker format: diagram="https://example.com/image.png" alt="Description"
 * Each marker must have a blank line before and after it.
 */

import { getImageUrl } from '../../utils/image';

/** The lesson text to turn into visible content. */
type LessonContentRendererProps = { content: string };

/**
 * Renders paragraphs and diagram markers without treating lesson text as HTML.
 * Images appear on their own row with a caption and alternative text.
 */
export default function LessonContentRenderer({
  content,
}: LessonContentRendererProps) {
  const paragraphs = content.split(/\n\s*\n/);

  return (
    <div className="lesson-reading">
      {paragraphs.map((paragraph, index) => {
        const diagram = paragraph.trim().match(/^diagram="([^"]+)"\s+alt="([^"]+)"$/);

        {/**If the paragraph is the diagram syntax render it as an image */}
        if (diagram) {
          const imageUrl = getImageUrl(diagram[1]);
          if (!imageUrl) return null;

          return (
            <figure className="lesson-diagram" key={index}>
              <div className="lesson-diagram__image-area">
                <img
                  src={imageUrl}
                  alt={diagram[2]}
                  loading="lazy"
                  decoding="async"
                  className="lesson-diagram__image"
                />
              </div>
              <figcaption className="lesson-diagram__caption">
                {diagram[2]}
              </figcaption>
            </figure>
          );
        }

        {/**If the paragraph is regular text, render in a paragraph tag*/}
        return (
          <p className="lesson-reading__paragraph" key={index}>
            {paragraph}
          </p>
        );
      })}
    </div>
  );
}
