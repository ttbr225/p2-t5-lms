package com.rev.lms_backend.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import com.rev.lms_backend.service.ReviewService;
import com.rev.lms_backend.dto.*;
import com.rev.lms_backend.model.Review;

import jakarta.validation.Valid;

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

    @GetMapping("/{studentId}/{classId}")
    public Review getReviewByStudentIdAndClassId(
            @PathVariable Integer studentId,
            @PathVariable Integer classId) {
        return reviewService.getReviewByStudentIdAndClassId(studentId, classId);
    }

    @PostMapping
    public ResponseEntity<Review> createReview(@Valid @RequestBody Review review) {
        Review createdReview = reviewService.createReview(review);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdReview);
    }

    @PutMapping("/{userId}/{classId}")
    public Review updateReview(
            @PathVariable Integer userId,
            @PathVariable Integer classId,
            @Valid @RequestBody Review review) {
        return reviewService.updateReview(userId, classId, review);
    }

    @DeleteMapping("/{id}")
    public String deleteReview(@PathVariable Integer id) {
        return "Delete review " + id;
    }
}