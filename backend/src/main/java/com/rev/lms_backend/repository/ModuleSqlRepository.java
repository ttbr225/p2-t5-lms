/** Reads module names, order, and content references from MySQL. */
package com.rev.lms_backend.repository;

import com.rev.lms_backend.dto.response.ModuleItemSummary;
import com.rev.lms_backend.dto.response.ModuleSummary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

/** SQL controls course membership and display position, including after a move. */
@Repository
public class ModuleSqlRepository {
    private final JdbcTemplate jdbc;

    /** Reuses Spring's configured MySQL connection. */
    public ModuleSqlRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    /** Loads module headers in saved order; item lists are filled by the service. */
    public List<ModuleSummary> findModules(int courseId) {
        return jdbc.query("""
            SELECT module_id, name, position FROM course_modules
            WHERE class_id = ? ORDER BY position, module_id
            """, (row, index) -> new ModuleSummary(row.getString("module_id"),
                row.getString("name"), row.getInt("position"), List.of()), courseId);
    }

    /** Reads ordered references and assessment titles, constrained to the same course. */
    public List<ModuleItemSummary> findItems(int courseId) {
        return jdbc.query("""
            SELECT i.item_id, i.module_id, i.kind, i.lesson_id, i.assessment_id,
                   i.position, a.name AS assessment_title
            FROM module_items i
            JOIN course_modules m ON m.module_id = i.module_id AND m.class_id = i.class_id
            LEFT JOIN assessments a ON a.assessment_id = i.assessment_id AND a.class_id = i.class_id
            WHERE i.class_id = ? ORDER BY m.position, m.module_id, i.position, i.item_id
            """, (row, index) -> new ModuleItemSummary(row.getString("item_id"),
                row.getString("module_id"), "LESSON".equals(row.getString("kind")) ? "lesson" : "assessment",
                row.getString("lesson_id"), row.getObject("assessment_id", Integer.class),
                row.getInt("position"), row.getString("assessment_title")), courseId);
    }

    /** Resolves a lesson only through its course's registered SQL membership. */
    public Optional<String> findLessonModule(int courseId, String lessonId) {
        return jdbc.query("""
            SELECT i.module_id FROM module_items i
            JOIN course_modules m ON m.module_id = i.module_id AND m.class_id = i.class_id
            WHERE i.class_id = ? AND i.lesson_id = ? AND i.kind = 'LESSON'
            """, (row, index) -> row.getString("module_id"), courseId, lessonId).stream().findFirst();
    }
    /** Locks the containing module so concurrent lesson inserts receive distinct positions. */
    public void lockModule(int courseId, String moduleId) {
        var found = jdbc.query("SELECT module_id FROM course_modules WHERE class_id = ? AND module_id = ? FOR UPDATE",
            (row, index) -> row.getString("module_id"), courseId, moduleId);
        if (found.isEmpty()) throw new org.springframework.web.server.ResponseStatusException(
            org.springframework.http.HttpStatus.NOT_FOUND, "Module not found in this course.");
    }

    /** Appends a newly created lesson reference inside the caller's SQL transaction. */
    public void insertLesson(int courseId, String moduleId, String lessonId) {
        Integer position = jdbc.queryForObject("SELECT COALESCE(MAX(position), -1) + 1 FROM module_items WHERE class_id = ? AND module_id = ?",
            Integer.class, courseId, moduleId);
        jdbc.update("INSERT INTO module_items (item_id, class_id, module_id, kind, lesson_id, assessment_id, position) VALUES (?, ?, ?, 'LESSON', ?, NULL, ?)",
            java.util.UUID.randomUUID().toString(), courseId, moduleId, lessonId, position == null ? 0 : position);
        jdbc.update("UPDATE classes SET lesson_count = (SELECT COUNT(*) FROM module_items WHERE class_id = ? AND kind = 'LESSON') WHERE class_id = ?", courseId, courseId);
    }

}
