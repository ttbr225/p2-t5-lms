/** Checks required content, UUID choices, and rejection of browser audit fields. */
package com.rev.lms_backend.utils;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
class LessonContentValidatorTest {
    private Map<String,Object> valid(){return new HashMap<>(Map.of("name","  Variables  ","learningObjectives",List.of("Explain variables"),
        "description",Map.of("type","doc","content",List.of(Map.of("type","paragraph","content",List.of(Map.of("type","text","text","A variable stores a value.")))))));}
    @Test void trimsNameAndKeepsRichContent(){assertEquals("Variables",LessonContentValidator.validate(valid()).get("name"));}
    @Test void auditFieldsCannotBePartOfEditableContent(){var data=valid();data.put("created_by",999);assertThrows(IllegalArgumentException.class,()->LessonContentValidator.validate(data));}
    @Test void rejectsEmptyObjectives(){var data=valid();data.put("learningObjectives",List.of());assertThrows(IllegalArgumentException.class,()->LessonContentValidator.validate(data));}
    @Test void zeroQuestionsAreOmitted(){var data=valid();data.put("practiceQuestions",List.of());assertFalse(LessonContentValidator.validate(data).containsKey("practiceQuestions"));}
    @Test void rejectsNameBasedPracticeId(){var data=valid();data.put("practiceQuestions",List.of(Map.of("id","question-name","prompt","Question?","options",List.of(),"correctOptionId","answer")));assertThrows(IllegalArgumentException.class,()->LessonContentValidator.validate(data));}
}
