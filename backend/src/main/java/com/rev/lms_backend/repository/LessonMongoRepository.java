/** Reads published lesson snapshots from the existing lessons_mongo collection. */
package com.rev.lms_backend.repository;

import com.mongodb.ConnectionString;
import com.mongodb.MongoException;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import com.mongodb.client.MongoCollection;
import jakarta.annotation.PreDestroy;
import org.bson.Document;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Repository;
import org.springframework.web.server.ResponseStatusException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import static com.mongodb.client.model.Filters.and;
import static com.mongodb.client.model.Filters.eq;
import static com.mongodb.client.model.Filters.in;
import static com.mongodb.client.model.Projections.include;

/** Uses the same URI setting as Module 4 without changing its private Mongo client. */
@Repository
public class LessonMongoRepository {
    private final MongoClient client;
    private final MongoCollection<Document> lessons;

    /** Creates a managed client; a blank URI leaves other modules able to start. */
    @Autowired
    public LessonMongoRepository(@Value("${lms.mongo.uri:}") String uri) {
        if (uri.isBlank()) {
            client = null;
            lessons = null;
        } else {
            ConnectionString connection = new ConnectionString(uri);
            client = MongoClients.create(connection);
            String database = connection.getDatabase();
            lessons = client.getDatabase(database == null ? "lms_content" : database)
                .getCollection("lessons_mongo");
        }
    }

    /** Allows a collection substitute in repository unit tests, without opening a client. */
    LessonMongoRepository(MongoCollection<Document> lessons) {
        this.client = null;
        this.lessons = lessons;
    }

    /** Fetches only published titles for SQL-registered lessons, using one Mongo query. */
    public Map<String, String> findPublishedTitles(int courseId, List<String> lessonIds) {
        if (lessonIds.isEmpty()) return Map.of();
        requireConfigured();
        try {
            List<Document> documents = lessons.find(and(eq("class_id", courseId), in("_id", lessonIds)))
                .projection(include("_id", "published.name")).into(new ArrayList<>());
            Map<String, String> titles = new LinkedHashMap<>();
            for (Document document : documents) {
                Document published = document.get("published", Document.class);
                if (published != null && published.get("name") instanceof String name && !name.isBlank()) {
                    titles.put(document.getString("_id"), name);
                }
            }
            return titles;
        } catch (MongoException error) {
            throw unavailable();
        }
    }

    /** Fetches a published snapshot for the matching course and ID; never fetches draft. */
    public Optional<Map<String, Object>> findPublished(int courseId, String lessonId) {
        requireConfigured();
        try {
            Document document = lessons.find(and(eq("_id", lessonId), eq("class_id", courseId)))
                .projection(include("published")).first();
            if (document == null) return Optional.empty();
            Document published = document.get("published", Document.class);
            if (published == null || !(published.get("name") instanceof String name) || name.isBlank()) {
                return Optional.empty();
            }
            return Optional.of(new LinkedHashMap<>(published));
        } catch (MongoException error) {
            throw unavailable();
        }
    }

    /** Reports missing Mongo configuration only when this feature is used. */
    private void requireConfigured() {
        if (lessons == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Set LMS_MONGO_URI to enable lesson storage.");
        }
    }

    /** Returns a readable failure without disclosing connection credentials. */
    private ResponseStatusException unavailable() {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Lesson storage is unavailable.");
    }

    /** Closes this feature's client when Spring stops, without affecting Module 4's client. */
    @PreDestroy
    public void close() { if (client != null) client.close(); }
    /** Loads draft titles for management mode without returning full lesson bodies. */
    public Map<String, String> findDraftTitles(int courseId, List<String> lessonIds) {
        if (lessonIds.isEmpty()) return Map.of();
        requireConfigured();
        try {
            List<Document> documents = lessons.find(and(eq("class_id", courseId), in("_id", lessonIds)))
                .projection(include("_id", "draft.name")).into(new ArrayList<>());
            Map<String, String> titles = new LinkedHashMap<>();
            for (Document document : documents) {
                Document draft = document.get("draft", Document.class);
                if (draft != null && draft.get("name") instanceof String name) titles.put(document.getString("_id"), name);
            }
            return titles;
        } catch (MongoException error) { throw unavailable(); }
    }

    /** Reads editor snapshots after the service has checked management permission. */
    public Document findEditable(int courseId, String lessonId) {
        requireConfigured();
        try {
            return lessons.find(and(eq("_id", lessonId), eq("class_id", courseId)))
                .projection(include("_id", "draft", "published", "version")).first();
        } catch (MongoException error) { throw unavailable(); }
    }

    /** Initializes required audit fields from the server clock and authenticated user. */
    public Document insertLesson(int courseId, String moduleId, String lessonId,
                                 Map<String, Object> content, boolean publish, int authorId) {
        requireConfigured();
        java.util.Date now = new java.util.Date();
        Document document = new Document("_id", lessonId).append("schema_version", 1)
            .append("class_id", courseId).append("module_id", moduleId).append("version", 1)
            .append("draft", new Document(content)).append("published", publish ? new Document(content) : null)
            .append("created_at", now).append("created_by", authorId)
            .append("modified_at", null).append("modified_by", null);
        try { lessons.insertOne(document); return document; }
        catch (MongoException error) { throw unavailable(); }
    }

    /** Atomically changes content, version, and modification audit values; creation fields stay intact. */
    public Document saveLesson(int courseId, String lessonId, long expectedVersion,
                               Map<String, Object> content, boolean publish, int authorId) {
        requireConfigured();
        Document values = new Document("draft", new Document(content))
            .append("modified_at", new java.util.Date()).append("modified_by", authorId);
        if (publish) values.append("published", new Document(content));
        try {
            Document saved = lessons.findOneAndUpdate(
                and(eq("_id", lessonId), eq("class_id", courseId), eq("version", expectedVersion)),
                new Document("$set", values).append("$inc", new Document("version", 1)),
                new com.mongodb.client.model.FindOneAndUpdateOptions()
                    .returnDocument(com.mongodb.client.model.ReturnDocument.AFTER));
            if (saved == null) throw new ResponseStatusException(HttpStatus.CONFLICT,
                "This lesson changed since you opened it. Reload before saving.");
            return saved;
        } catch (MongoException error) { throw unavailable(); }
    }

}
