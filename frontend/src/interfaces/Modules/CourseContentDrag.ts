/** @file Identifies a dragged module or a stable SQL content row. */
/** Only lessons may move between modules; assessment rows may be reordered within their module. */
export type CourseContentDrag =
  | { kind: "module"; moduleId: string }
  | { kind: "item"; moduleId: string; itemId: string; lessonId?: string };
