package com.rev.lms_backend.module4;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

@RestController
class Module4Controller {
    record Submission(Map<String, String> answers, String attemptId) {}

    private final Module4Service service;

    Module4Controller(Module4Service service) {
        this.service = service;
    }

    @GetMapping("/api/courses")
    List<Module4Service.Course> courses() {
        return service.courses();
    }

    @GetMapping("/api/v1/module4/progress")
    Module4Service.Progress progress(Principal principal) {
        return service.progress(principal.getName());
    }

    @PostMapping(path = "/api/v1/module4/enrollments/{courseId}", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void enroll(Principal principal, @PathVariable int courseId, @RequestBody Map<String, Object> body) {
        service.enroll(principal.getName(), courseId);
    }

    @PostMapping(path = "/api/v1/assessments/{assessmentId}/attempts", consumes = MediaType.APPLICATION_JSON_VALUE)
    Module4Service.Result submit(Principal principal, @PathVariable int assessmentId, @RequestBody Submission submission) {
        return service.submit(principal.getName(), assessmentId, submission.answers(), submission.attemptId());
    }
}
