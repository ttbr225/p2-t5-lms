import { useMemo } from 'react';
import { Link } from 'react-router';
import { LuChevronDown } from 'react-icons/lu';

const lessonListStyles = String.raw`
.lesson-list {
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
  color: #16161d;
}

.lesson-list__header {
  margin-bottom: 28px;
}

.lesson-list__header h1 {
  margin: 0;
  font-size: 1.65rem;
  line-height: 1.25;
}

.lesson-list__section {
  margin-bottom: 28px;
}

.lesson-list__section h2 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 12px;
  font-size: 1.1rem;
}

.lesson-list__count {
  display: inline-grid;
  min-width: 24px;
  height: 24px;
  place-items: center;
  padding: 0 6px;
  border-radius: 999px;
  background: #e8f5fc;
  color: #056b9f;
  font-size: 0.75rem;
}

.lesson-list__items {
  overflow: visible;
  border: 1px solid #d8dee5;
  border-radius: 10px;
  background: #fff;
}

.lesson-list__column-headings,
.lesson-list__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(110px, 160px) minmax(100px, 140px) minmax(104px, max-content);
  align-items: center;
  gap: 16px;
  padding: 12px 16px;
}

.lesson-list__column-headings {
  border-bottom: 1px solid #e6e9ed;
  color: #59636e;
  font-size: 0.8rem;
  font-weight: 600;
}

.lesson-list__row {
  position: relative;
  min-height: 58px;
}

.lesson-list__item + .lesson-list__item {
  border-top: 1px solid #e6e9ed;
}

.lesson-list__name {
  min-width: 0;
}

.lesson-list__title {
  overflow-wrap: anywhere;
  font-weight: 500;
}

.lesson-list__class {
  display: block;
  margin-top: 3px;
  color: #59636e;
  font-size: 0.8rem;
}

.lesson-list__due-date,
.lesson-list__points {
  color: #424b55;
  font-size: 0.9rem;
}

.lesson-list__points {
  font-variant-numeric: tabular-nums;
}

.lesson-list__feedback {
  flex-shrink: 0;
}

.lesson-list__actions {
  position: relative;
  display: flex;
  min-width: max-content;
  align-items: center;
  justify-self: end;
  gap: 8px;
  white-space: nowrap;
}

.lesson-list__view-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 56px;
  min-height: 32px;
  padding: 0 10px;
  border: 1px solid #b9dff2;
  border-radius: 6px;
  background: #e8f5fc;
  color: #056b9f;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
}

.lesson-list__view-button:hover,
.lesson-list__view-button:focus-visible {
  border-color: #056b9f;
  background: #d7effa;
  outline: none;
}

.lesson-list__feedback summary {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 6px;
  color: #056b9f;
  cursor: pointer;
  list-style: none;
}

.lesson-list__feedback summary::-webkit-details-marker {
  display: none;
}

.lesson-list__feedback summary:hover,
.lesson-list__feedback summary:focus-visible {
  background: #e8f5fc;
  outline: none;
}

.lesson-list__feedback[open] summary svg {
  transform: rotate(180deg);
}

.lesson-list__feedback-content {
  position: absolute;
  z-index: 1;
  top: calc(100% + 6px);
  right: 0;
  width: min(320px, 80vw);
  padding: 14px 16px;
  border: 1px solid #d8dee5;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 8px 24px rgb(22 22 29 / 12%);
  font-size: 0.9rem;
}

.lesson-list__feedback-content p {
  margin: 6px 0 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.lesson-list__empty {
  margin: 0;
  padding: 18px 16px;
  color: #59636e;
  font-size: 0.9rem;
}

@media (max-width: 600px) {
  .lesson-list__column-headings {
    display: none;
  }

  .lesson-list__row {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 6px 12px;
  }

  .lesson-list__name {
    grid-column: 1;
  }

  .lesson-list__due-date {
    grid-column: 1;
    font-size: 0.8rem;
  }

  .lesson-list__points {
    grid-column: 2;
    grid-row: 1;
    text-align: right;
  }

  .lesson-list__actions {
    grid-column: 2;
    grid-row: 2;
    justify-self: end;
  }
}
`;

export interface LessonListItem {
  id: string | number;
  name: string;
  Class: string;
  lessonRoute: string;
  dueDate: string | Date | null;
  createdAt?: string | Date | null;
  totalPoints: number | null;
  earnedPoints?: number | null;
  feedback?: string | null;
  classStatus: boolean;
  isCompleted: boolean;
}

interface LessonListProps {
  items: LessonListItem[];
}

type LessonGroup = 'current' | 'completed' | 'archived';

const groupLabels: Record<LessonGroup, string> = {
  current: 'Current',
  completed: 'Completed',
  archived: 'Archived',
};

function getGroup(item: LessonListItem): LessonGroup {
  if (item.isCompleted) return 'completed';
  return item.classStatus ? 'current' : 'archived';
}

function getDueTime(dueDate: LessonListItem['dueDate']): number {
  if (!dueDate) return Number.POSITIVE_INFINITY;
  const timestamp = new Date(dueDate).getTime();
  return Number.isNaN(timestamp) ? Number.POSITIVE_INFINITY : timestamp;
}

function getCreationTime(createdAt: LessonListItem['createdAt']): number {
  if (!createdAt) return Number.NEGATIVE_INFINITY;
  const timestamp = new Date(createdAt).getTime();
  return Number.isNaN(timestamp) ? Number.NEGATIVE_INFINITY : timestamp;
}

function formatDueDate(dueDate: LessonListItem['dueDate']): string {
  if (!dueDate || Number.isNaN(getDueTime(dueDate))) return '—';
  return new Date(dueDate).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getDateTimeAttribute(dueDate: LessonListItem['dueDate']): string | undefined {
  const timestamp = getDueTime(dueDate);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : undefined;
}

function LessonRow({
  item,
  group,
}: {
  item: LessonListItem;
  group: LessonGroup;
}) {
  const feedback = item.feedback?.trim();
  const showsEarnedPoints = group !== 'current';
  const showsViewButton = group === 'current' || item.totalPoints === null;

  return (
    <article className="lesson-list__item">
      <div className="lesson-list__row">
        <div className="lesson-list__name">
          <span className="lesson-list__title">{item.name}</span>
          <span className="lesson-list__class">Class: {item.Class}</span>
        </div>
        <time className="lesson-list__due-date" dateTime={getDateTimeAttribute(item.dueDate)}>
          {formatDueDate(item.dueDate)}
        </time>
        <span className="lesson-list__points" aria-label={showsEarnedPoints ? 'Earned points / total points' : 'Total points'}>
          {showsEarnedPoints
            ? `${item.earnedPoints ?? ''} / ${item.totalPoints ?? ''}`
            : item.totalPoints ?? ''}
        </span>
        <div className="lesson-list__actions">
          {feedback ? (
            <details className="lesson-list__feedback">
              <summary aria-label={`Show feedback for ${item.name}`}>
                <LuChevronDown aria-hidden="true" />
              </summary>
              <div className="lesson-list__feedback-content">
                <strong>Feedback</strong>
                <p>{feedback}</p>
              </div>
            </details>
          ) : null}
          {showsViewButton ? (
            <Link
              className="lesson-list__view-button"
              data-lesson-route={item.lessonRoute}
              to={item.lessonRoute}
              aria-label={`View ${item.name}`}
            >
              View
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default function LessonList({ items }: LessonListProps) {
  const groups = useMemo(() => {
    const grouped: Record<LessonGroup, LessonListItem[]> = {
      current: [],
      completed: [],
      archived: [],
    };

    items.forEach((item) => grouped[getGroup(item)].push(item));
    Object.values(grouped).forEach((group) =>
      group.sort((a, b) => {
        const dueA = getDueTime(a.dueDate);
        const dueB = getDueTime(b.dueDate);
        const hasDueA = Number.isFinite(dueA);
        const hasDueB = Number.isFinite(dueB);
        if (hasDueA && hasDueB) return dueA - dueB;
        if (hasDueA) return -1;
        if (hasDueB) return 1;
        const createdOrder = getCreationTime(b.createdAt) - getCreationTime(a.createdAt);
        return Number.isNaN(createdOrder) ? 0 : createdOrder;
      }),
    );

    return grouped;
  }, [items]);

  return (
    <section className="lesson-list" aria-labelledby="lesson-list-title">
      <style>{lessonListStyles}</style>
      <header className="lesson-list__header">
        <h1 id="lesson-list-title">Lessons &amp; Assignments</h1>
      </header>

      {(Object.keys(groupLabels) as LessonGroup[]).map((group) => (
        <section className="lesson-list__section" key={group} aria-labelledby={`lesson-list-${group}`}>
          <h2 id={`lesson-list-${group}`}>
            {groupLabels[group]}
            <span className="lesson-list__count">{groups[group].length}</span>
          </h2>
          {groups[group].length ? (
            <div className="lesson-list__items">
              <div className="lesson-list__column-headings" aria-hidden="true">
                <span>Lesson / Assignment</span>
                <span>Due date</span>
                <span>{group === 'current' ? 'Total points' : 'Score'}</span>
                <span />
              </div>
              {groups[group].map((item) => (
                <LessonRow key={item.id} item={item} group={group} />
              ))}
            </div>
          ) : (
            <p className="lesson-list__empty">No {groupLabels[group].toLowerCase()} lessons or assessments.</p>
          )}
        </section>
      ))}
    </section>
  );
}
