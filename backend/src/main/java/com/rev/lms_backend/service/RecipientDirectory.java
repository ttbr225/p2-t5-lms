package com.rev.lms_backend.service;

import java.util.List;

import com.rev.lms_backend.enums.Roles;

/**
 * The questions this module needs answered about users and classes, which belong to
 * Modules 1, 2 and 4. JdbcRecipientDirectory answers them with read-only SQL for now;
 * once those modules expose services, replace it with an implementation that calls them.
 */
public interface RecipientDirectory {

    List<Integer> studentsInClass(Integer classId);

    List<Integer> usersWithRole(Roles role);

    List<Integer> allUsers();

    boolean userExists(Integer userId);

    boolean classExists(Integer classId);

    boolean isTeacherOfClass(Integer teacherId, Integer classId);

    /** True if the student is enrolled in at least one class this teacher teaches. */
    boolean isStudentOfTeacher(Integer teacherId, Integer studentId);
}
