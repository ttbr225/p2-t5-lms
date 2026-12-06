/** Checks published-only projections, scoped filters, and readable Mongo failures. */
package com.rev.lms_backend.repository;
import com.mongodb.MongoException;
import com.mongodb.MongoClientSettings;
import com.mongodb.client.FindIterable;
import com.mongodb.client.MongoCollection;
import org.bson.Document;
import org.bson.conversions.Bson;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class LessonMongoRepositoryTest {
    MongoCollection<Document> collection; FindIterable<Document> query; LessonMongoRepository repository;
    @SuppressWarnings("unchecked") @BeforeEach void setup() {
        collection=mock(MongoCollection.class); query=mock(FindIterable.class); repository=new LessonMongoRepository(collection);
        when(collection.find(any(Bson.class))).thenReturn(query); when(query.projection(any(Bson.class))).thenReturn(query);
    }
    @Test void readsPublishedSnapshotWithoutDraftAndScopesFilter() {
        when(query.first()).thenReturn(new Document("_id","d0ee025f-a0ab-484b-aa25-cbc28e6249c2").append("published",new Document("name","Published title")));
        assertEquals("Published title",repository.findPublished(2,"d0ee025f-a0ab-484b-aa25-cbc28e6249c2").orElseThrow().get("name"));
        ArgumentCaptor<Bson> projection=ArgumentCaptor.forClass(Bson.class); verify(query).projection(projection.capture());
        Document fields=Document.parse(projection.getValue().toBsonDocument(Document.class,MongoClientSettings.getDefaultCodecRegistry()).toJson());
        assertEquals(1,fields.getInteger("published")); assertFalse(fields.containsKey("draft"));
        ArgumentCaptor<Bson> filter=ArgumentCaptor.forClass(Bson.class); verify(collection).find(filter.capture());
        Document actual=Document.parse(filter.getValue().toBsonDocument(Document.class,MongoClientSettings.getDefaultCodecRegistry()).toJson());
        assertEquals(new Document("$and",List.of(new Document("_id","d0ee025f-a0ab-484b-aa25-cbc28e6249c2"),new Document("class_id",2))),actual);
    }
    @Test void unpublishedSnapshotIsNotReturned() {
        when(query.first()).thenReturn(new Document("published",null)); assertTrue(repository.findPublished(2,"d0ee025f-a0ab-484b-aa25-cbc28e6249c2").isEmpty());
    }
    @Test void absentDocumentIsNotReturned() {
        when(query.first()).thenReturn(null); assertTrue(repository.findPublished(2,"d0ee025f-a0ab-484b-aa25-cbc28e6249c2").isEmpty());
    }
    @Test void batchTitlesSkipUnpublishedAndSelectOnlyPublishedNames() {
        when(query.into(org.mockito.ArgumentMatchers.<Document>anyList())).thenAnswer(call->{
            List<Document> result=call.getArgument(0);
            result.add(new Document("_id","d0ee025f-a0ab-484b-aa25-cbc28e6249c2").append("published",new Document("name","First")));
            result.add(new Document("_id","b4a71b11-4b9f-4231-a5e5-eda5e38e2ccc").append("published",null)); return result;
        });
        assertEquals(Map.of("d0ee025f-a0ab-484b-aa25-cbc28e6249c2","First"),repository.findPublishedTitles(2,List.of("d0ee025f-a0ab-484b-aa25-cbc28e6249c2","b4a71b11-4b9f-4231-a5e5-eda5e38e2ccc")));
        ArgumentCaptor<Bson> projection=ArgumentCaptor.forClass(Bson.class);verify(query).projection(projection.capture());
        Document actual=Document.parse(projection.getValue().toBsonDocument(Document.class,MongoClientSettings.getDefaultCodecRegistry()).toJson());
        assertEquals(1,actual.getInteger("published.name"));assertFalse(actual.containsKey("draft"));
    }
    @Test void emptyIdListDoesNotQueryMongo() {
        assertTrue(repository.findPublishedTitles(2,List.of()).isEmpty());verifyNoInteractions(collection);
    }
    @Test void missingConfigurationReportsServiceUnavailableOnRead() {
        LessonMongoRepository unavailable=new LessonMongoRepository("");
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE,assertThrows(ResponseStatusException.class,()->unavailable.findPublished(2,"d0ee025f-a0ab-484b-aa25-cbc28e6249c2")).getStatusCode());
        unavailable.close();
    }
    @Test void connectionFailureDoesNotDiscloseCredentials() {
        when(query.first()).thenThrow(new MongoException("secret connection detail"));
        ResponseStatusException error=assertThrows(ResponseStatusException.class,()->repository.findPublished(2,"d0ee025f-a0ab-484b-aa25-cbc28e6249c2"));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE,error.getStatusCode());assertFalse(error.getReason().contains("secret"));
    }
    @Test void insertFillsAllAuditKeysFromServerAndAuthor() {
        Date before=new Date();
        Document created=repository.insertLesson(2,"dc20fddb-b01e-444a-9f83-5e98558463c5",
            "d0ee025f-a0ab-484b-aa25-cbc28e6249c2",Map.of("name","Lesson"),false,1);
        assertEquals(1,created.getInteger("created_by"));assertInstanceOf(Date.class,created.get("created_at"));
        assertFalse(created.getDate("created_at").before(before));assertTrue(created.containsKey("modified_at"));
        assertTrue(created.containsKey("modified_by"));assertNull(created.get("modified_at"));assertNull(created.get("modified_by"));
        assertNull(created.get("published"));verify(collection).insertOne(created);
    }
    @Test void draftSaveUpdatesModifierAndVersionWithoutChangingCreationOrPublished() {
        when(collection.findOneAndUpdate(any(Bson.class),any(Bson.class),any(com.mongodb.client.model.FindOneAndUpdateOptions.class)))
            .thenReturn(new Document("version",2));
        repository.saveLesson(2,"d0ee025f-a0ab-484b-aa25-cbc28e6249c2",1,Map.of("name","Changed draft"),false,7);
        ArgumentCaptor<Bson> update=ArgumentCaptor.forClass(Bson.class);
        ArgumentCaptor<Bson> filter=ArgumentCaptor.forClass(Bson.class);
        verify(collection).findOneAndUpdate(filter.capture(),update.capture(),any(com.mongodb.client.model.FindOneAndUpdateOptions.class));
        Document actual=Document.parse(update.getValue().toBsonDocument(Document.class,MongoClientSettings.getDefaultCodecRegistry()).toJson());
        Document values=actual.get("$set",Document.class);
        assertEquals(7,values.getInteger("modified_by"));assertInstanceOf(Date.class,values.get("modified_at"));
        assertFalse(values.containsKey("created_at"));assertFalse(values.containsKey("created_by"));assertFalse(values.containsKey("published"));
        assertEquals(1,actual.get("$inc",Document.class).getInteger("version"));
        Document where=Document.parse(filter.getValue().toBsonDocument(Document.class,MongoClientSettings.getDefaultCodecRegistry()).toJson());
        assertTrue(where.toJson().contains("version"));assertTrue(where.toJson().contains("class_id"));
    }
    @Test void publishSetsPublishedSnapshotInTheSameUpdate() {
        when(collection.findOneAndUpdate(any(Bson.class),any(Bson.class),any(com.mongodb.client.model.FindOneAndUpdateOptions.class)))
            .thenReturn(new Document("version",2));
        repository.saveLesson(2,"d0ee025f-a0ab-484b-aa25-cbc28e6249c2",1,Map.of("name","Published"),true,1);
        ArgumentCaptor<Bson> update=ArgumentCaptor.forClass(Bson.class);
        verify(collection).findOneAndUpdate(any(Bson.class),update.capture(),any(com.mongodb.client.model.FindOneAndUpdateOptions.class));
        Document actual=Document.parse(update.getValue().toBsonDocument(Document.class,MongoClientSettings.getDefaultCodecRegistry()).toJson());
        Document values=actual.get("$set",Document.class);assertEquals(values.get("draft"),values.get("published"));
    }
    @Test void staleVersionReturnsConflictInsteadOfOverwriting() {
        when(collection.findOneAndUpdate(any(Bson.class),any(Bson.class),any(com.mongodb.client.model.FindOneAndUpdateOptions.class))).thenReturn(null);
        assertEquals(HttpStatus.CONFLICT,assertThrows(ResponseStatusException.class,
            ()->repository.saveLesson(2,"d0ee025f-a0ab-484b-aa25-cbc28e6249c2",1,Map.of("name","Old"),false,1)).getStatusCode());
    }

}
