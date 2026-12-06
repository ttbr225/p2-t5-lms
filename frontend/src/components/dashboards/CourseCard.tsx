/** @file Displays a course card and links to its ordered learning content. */
import { LuBookOpen, LuClock } from "react-icons/lu";
import { Link } from "react-router";
import type { Course, Role } from "../../types";
import { courseModulesPath } from "../../features/learningContent/learningContent";
import "./CourseCard.css";

interface Props {
  course: Course;
  role?: Role;
}

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const fmt = (date: Date) =>
  date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

/** Uses the dashboard role for the course-content route; actual authorization belongs on the server. */
export default function CourseCard({ course, role = "student" }: Props) {
  const [from, to] = course.theme;

  return (
    <article className="course-card">
      <div
        className="thumb"
        style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
      >
        <span className="thumb-letter">{course.title[0]}</span>
      </div>

      <div className="card-body">
        <span className="category" style={{ color: to }}>
          {course.category}
        </span>
        <h3 className="card-title">{course.title}</h3>
        <span
          className={`status ${course.isActive ? "is-active" : "is-inactive"}`}
        >
          {course.isActive ? "Active" : "Inactive"}
        </span>

        <div className="meta">
          <span>
            <LuBookOpen />
            {course.lessons} lessons
          </span>
          <span>
            <LuClock /> {course.durationHours}h
          </span>
          <p className="dates">
            {fmt(course.startDate)} – {fmt(course.endDate)}
          </p>
        </div>

        <div className="card-row">
          <span className="avatar avatar-sm" style={{ background: to }}>
            {initials(course.instructor)}
          </span>
          <span>by {course.instructor}</span>
        </div>

        <Link
          className="btn btn-outline btn-block"
          to={courseModulesPath(role, course.id)}
        >
          View course content
        </Link>
      </div>
    </article>
  );
}
