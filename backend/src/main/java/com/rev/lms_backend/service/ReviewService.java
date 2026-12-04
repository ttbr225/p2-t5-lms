package com.rev.lms_backend.service;

import com.rev.lms_backend.model.Review;
import com.rev.lms_backend.repository.ReviewRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;

    public ReviewService(ReviewRepository reviewRepository) {
        this.reviewRepository = reviewRepository;
    }

    public List<Review> getReviewsByClassId(Integer id) {
        // TODO
        return new List<Review>();
    }

    public Review createReview(Review review) {
        // TODO
        return null;
    }

    public Review updateReview(Integer id, Review review) {
        // TODO
        return null;
    }

    public void deleteReview(Integer id) {
        // TODO
    }
}