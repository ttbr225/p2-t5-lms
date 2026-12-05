package com.rev.lms_backend.module4;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.UpdateOptions;
import org.bson.Document;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Date;
import java.util.List;

import static com.mongodb.client.model.Filters.*;
import static com.mongodb.client.model.Updates.*;

final class Module4Attempts {
    static final int LIMIT = 3;
    record Attempt(int assessmentId, String attemptId, int earnedPoints, int totalPoints,
                   Instant submittedAt, String feedback) {}

    private final MongoCollection<Document> attempts;

    Module4Attempts(MongoCollection<Document> attempts) {
        this.attempts = attempts;
    }

    List<Attempt> forStudent(int course, int student) {
        var record = attempts.find(eq("_id", id(course, student))).first();
        if (record == null) return List.of();
        return record.getList("attempts", Document.class).stream().map(Module4Attempts::decode).toList();
    }

    Attempt record(int course, int student, int assessment, String attemptId,
                   int earned, int total, int legacyCount) {
        int remaining = LIMIT - legacyCount;
        if (remaining <= 0) throw limitReached();
        String id = id(course, student);
        var previous = findAttempt(course, student, assessment, attemptId);
        if (previous != null) return previous;

        attempts.updateOne(eq("_id", id), combine(
            setOnInsert("class_id", course),
            setOnInsert("student_id", student),
            setOnInsert("attempts", List.of())
        ), new UpdateOptions().upsert(true));

        var entry = new Document("assessment_id", assessment)
            .append("attempt_id", attemptId)
            .append("earned_points", earned)
            .append("total_points", total)
            .append("submitted_at", new Date())
            .append("feedback", "");

        // MongoDB updates one student/course document atomically, even across assessments.
        var updated = attempts.updateOne(and(eq("_id", id),
            exists("attempts." + (remaining - 1), false), ne("attempts.attempt_id", attemptId)),
            push("attempts", entry));
        if (updated.getModifiedCount() == 1) return decode(entry);
        previous = findAttempt(course, student, assessment, attemptId);
        if (previous != null) return previous;
        throw limitReached();
    }

    Attempt findAttempt(int course, int student, int assessment, String attemptId) {
        return forStudent(course, student).stream()
            .filter(item -> item.assessmentId() == assessment && item.attemptId().equals(attemptId))
            .findFirst().orElse(null);
    }

    boolean feedback(int course, int student, int assessment, String attemptId, String comment) {
        return attempts.updateOne(and(eq("_id", id(course, student)),
            elemMatch("attempts", and(eq("assessment_id", assessment), eq("attempt_id", attemptId)))),
            set("attempts.$.feedback", comment)).getMatchedCount() == 1;
    }

    private static Attempt decode(Document item) {
        return new Attempt(item.getInteger("assessment_id"), item.getString("attempt_id"),
            item.getInteger("earned_points"), item.getInteger("total_points"),
            item.getDate("submitted_at").toInstant(), item.getString("feedback"));
    }

    private static String id(int course, int student) {
        return course + ":" + student;
    }

    private static ResponseStatusException limitReached() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "You have used all three attempts for this course.");
    }
}
