package com.rev.lms_backend.controller;

import com.rev.lms_backend.dto.CourseResponse;
import com.rev.lms_backend.service.ClassService;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/classes")
public class ClassController {

    private final ClassService classService;

    public ClassController(ClassService classService) {
        this.classService = classService;
    }

    @GetMapping("/enrolled")
    public List<CourseResponse> getEnrolledCourses(Principal principal) {
        return classService.getEnrolledCourses(principal.getName());
    }

    @GetMapping("/teaching")
    public List<CourseResponse> getTeachingCourses(Principal principal) {
        return classService.getTeachingCourses(principal.getName());
    }
}
