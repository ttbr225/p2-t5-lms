/** @file Provides small test links until the team's sign-in flow supplies real users. */
import { Link } from "react-router";
import { courseModulesPath } from "../../features/learningContent/learningContent";
import "../../styles/Modules/CourseModules.css";

/** Opens the same course with each demo role without pretending these links are authentication. */
export default function ModuleDemoPage() {
  return (
    <main className="learning-page">
      <div className="learning-container">
        <h1>Learning content demo</h1>
        <p>
          These links test the frontend roles. They do not sign you in. Changes
          are stored in this browser.
        </p>
        <div className="learning-demo-links">
          {(["student", "teacher", "admin"] as const).map((role) => (
            <Link
              className="learning-button"
              key={role}
              to={courseModulesPath(role, 8)}
            >
              Open course 8 as {role}
            </Link>
          ))}
        </div>
        <p>
          The teacher demo manages course 8. The admin demo can manage any
          course.
        </p>
      </div>
    </main>
  );
}
