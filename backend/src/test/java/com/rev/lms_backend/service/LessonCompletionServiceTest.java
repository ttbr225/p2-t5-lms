/** Private lesson completion never accepts a target student's identity from the browser. */
package com.rev.lms_backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.rev.lms_backend.model.Users;
import com.rev.lms_backend.repository.*;

import org.junit.jupiter.api.Test;

import java.security.Principal;
import java.util.*;

class LessonCompletionServiceTest {
    @Test
    void savesOnlyTheCurrentAccountsCompletion() {
        var access = mock(CourseAccessService.class);
        var modules = mock(ModuleSqlRepository.class);
        var lessons = mock(LessonMongoRepository.class);
        var completion = mock(LessonCompletionRepository.class);
        var service = new LessonCompletionService(access, modules, lessons, completion);
        Principal p = () -> "teacher@example.com";
        Users user = new Users();
        user.setUserId(11);
        when(access.requireCurrent(p)).thenReturn(user);
        when(modules.findLessonModule(2, "lesson")).thenReturn(Optional.of("module"));
        when(lessons.findPublished(2, "lesson"))
                .thenReturn(Optional.of(Map.of("name", "Variables")));
        assertTrue(service.set(p, 2, "lesson", true));
        verify(completion).set(2, "lesson", 11, true);
        verify(access).requireReader(p, 2);
    }
}
