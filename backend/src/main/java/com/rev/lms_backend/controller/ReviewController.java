package com.rev.lms_backend.controller;

import org.springframework.web.bind.annotation.*;

import com.rev.lms_backend.service.ReviewService;
import com.rev.lms_backend.dto.*;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping("/{classid}")
    public List<ReviewDTO> getReviewsByClassId(@PathVariable("classid") Integer classId) {
        return reviewService.getReviewsForClass(classId);
    }

    @PostMapping
    public String createReview() {
        return "Create review";
    }

    @PutMapping("/{id}")
    public String updateReview(@PathVariable Integer id) {
        return "Update review " + id;
    }

    @DeleteMapping("/{id}")
    public String deleteReview(@PathVariable Integer id) {
        return "Delete review " + id;
    }
}