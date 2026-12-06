/** Stores assessment content and the existing reusable course question bank. */
package com.rev.lms_backend.repository;

import static com.mongodb.client.model.Filters.*;

import com.mongodb.client.model.*;

import org.bson.Document;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
public class AssessmentContentRepository {
    private final AssessmentMongoStore store;

    public AssessmentContentRepository(AssessmentMongoStore store) {
        this.store = store;
    }

    /** Loads a stored assessment, including an archived one when history must remain readable. */
    public Document find(int id) {
        return store.collection("assessments_mongo").find(eq("assessment_id", id)).first();
    }

    /**
     * One metadata query per course; projection does not send answer keys to the module service.
     */
    public List<Document> summaries(int courseId) {
        return store.collection("assessments_mongo")
                .find(and(eq("class_id", courseId), eq("deleted_at", null)))
                .projection(
                        Projections.include(
                                "assessment_id",
                                "class_id",
                                "module_id",
                                "assessment_name",
                                "description",
                                "start_at",
                                "due_by",
                                "time_limit_minutes",
                                "max_attempts",
                                "version",
                                "question_count"))
                .into(new ArrayList<>());
    }

    /** Course-scoped bank results are used only after manager authorization. */
    public List<Document> bank(int courseId) {
        return store.collection("question_bank")
                .find(eq("class_id", courseId))
                .sort(Sorts.ascending("prompt", "_id"))
                .into(new ArrayList<>());
    }

    /** Persists a newly authored question with server audit values. */
    public void addQuestion(Document question) {
        store.collection("question_bank").insertOne(question);
    }

    /** Inserts a new assessment; SQL registration is coordinated by the authoring service. */
    public void insert(Document assessment) {
        store.collection("assessments_mongo").insertOne(assessment);
    }

    /** Version compare-and-set protects another teacher/admin's later edit. */
    public boolean replace(int id, long expectedVersion, Document replacement) {
        return store.collection("assessments_mongo")
                        .replaceOne(
                                and(eq("assessment_id", id), eq("version", expectedVersion)),
                                replacement)
                        .getMatchedCount()
                == 1;
    }

    /** Only rolls back our just-written version; a newer change is never overwritten. */
    public boolean restore(int id, long changedVersion, Document before) {
        return replace(id, changedVersion, before);
    }

    /**
     * Removes only an insert belonging to a rolled-back SQL create; existing records are never
     * matched.
     */
    public void removeUncommitted(String uuid) {
        store.collection("assessments_mongo").deleteOne(and(eq("_id", uuid), eq("version", 1)));
    }
}
