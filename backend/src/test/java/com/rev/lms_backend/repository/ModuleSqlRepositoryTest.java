/** Runs the read queries against H2 in MySQL mode to check scope and ordering. */
package com.rev.lms_backend.repository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class ModuleSqlRepositoryTest {
    JdbcTemplate jdbc; ModuleSqlRepository repository;
    String m1=UUID.randomUUID().toString(), m2=UUID.randomUUID().toString(), other=UUID.randomUUID().toString();
    String lessonId=UUID.randomUUID().toString(), otherLesson=UUID.randomUUID().toString();
    String firstItem=UUID.randomUUID().toString(), secondItem=UUID.randomUUID().toString();
    @BeforeEach void setup() {
        jdbc=new JdbcTemplate(new DriverManagerDataSource("jdbc:h2:mem:"+UUID.randomUUID()+";MODE=MySQL;DB_CLOSE_DELAY=-1","sa",""));
        repository=new ModuleSqlRepository(jdbc);
        jdbc.execute("CREATE TABLE course_modules(module_id VARCHAR(36),class_id INT,name VARCHAR(255),position INT)");
        jdbc.execute("CREATE TABLE module_items(item_id VARCHAR(36),class_id INT,module_id VARCHAR(36),kind VARCHAR(20),lesson_id VARCHAR(36),assessment_id INT,position INT)");
        jdbc.execute("CREATE TABLE assessments(assessment_id INT,class_id INT,name VARCHAR(255))");
        jdbc.update("INSERT INTO course_modules VALUES(?,2,'Second',1),(?,2,'First',0),(?,3,'Other',0)",m2,m1,other);
        jdbc.update("INSERT INTO assessments VALUES(7,2,'Quiz'),(8,3,'Other course quiz')");
        jdbc.update("INSERT INTO module_items VALUES(?,2,?,'ASSESSMENT',NULL,7,1)",secondItem,m1);
        jdbc.update("INSERT INTO module_items VALUES(?,2,?,'LESSON',?,NULL,0)",firstItem,m1,lessonId);
        jdbc.update("INSERT INTO module_items VALUES(?,3,?,'LESSON',?,NULL,0)",UUID.randomUUID().toString(),other,otherLesson);
    }
    @Test void modulesAreScopedAndOrdered() {
        var result=repository.findModules(2);assertEquals(2,result.size());assertEquals("First",result.getFirst().name());assertEquals("Second",result.get(1).name());
    }
    @Test void itemOrderAndMatchingAssessmentTitleAreRead() {
        var result=repository.findItems(2);assertEquals(2,result.size());assertEquals(firstItem,result.getFirst().id());assertNull(result.getFirst().assessmentId());
        assertEquals("Quiz",result.get(1).title());assertEquals(7,result.get(1).assessmentId());
    }
    @Test void lessonCannotBeResolvedThroughAnotherCourse() {
        assertEquals(m1,repository.findLessonModule(2,lessonId).orElseThrow());
        assertTrue(repository.findLessonModule(3,lessonId).isEmpty());
    }
    @Test void mismatchedAssessmentCourseDoesNotExposeItsTitle() {
        jdbc.update("INSERT INTO module_items VALUES(?,2,?,'ASSESSMENT',NULL,8,2)",UUID.randomUUID().toString(),m1);
        assertNull(repository.findItems(2).get(2).title());
    }
}
