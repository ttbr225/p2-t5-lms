import { useState } from 'react';
import ClassAverageRating from '../Reviews/ClassAverageRating';
import ReviewGrid from '../Reviews/ReviewGrid';
import WriteReview from '../Reviews/Write_Review';
import type { Course } from '../../types';
import './ClassReviewsModal.css';

interface ClassReviewsModalProps {
  course: Course;
  userId: number;
  onClose: () => void;
}

/**
 * Student-facing reviews panel for a class: shows the category-wide average,
 * lets the student leave or edit their own review, and lists existing reviews.
 * A submit bumps {@link refreshKey} so the average and list re-fetch.
 */
export default function ClassReviewsModal({ course, userId, onClose }: ClassReviewsModalProps) {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div
      className="class-reviews-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Reviews for ${course.title}`}
      onClick={onClose}
    >
      <div className="class-reviews-panel" onClick={(e) => e.stopPropagation()}>
        <header className="class-reviews-head">
          <div>
            <h2>{course.title}</h2>
            <ClassAverageRating key={`avg-${refreshKey}`} classId={course.id} />
          </div>
          <button
            type="button"
            className="class-reviews-close"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </header>

        <WriteReview
          userId={userId}
          classId={course.id}
          className={course.title}
          instructorName={course.instructor}
          onSubmit={() => setRefreshKey((key) => key + 1)}
        />

        <ReviewGrid key={`grid-${refreshKey}`} classId={course.id} />
      </div>
    </div>
  );
}
