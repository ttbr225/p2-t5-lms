package com.rev.lms_backend.service;

import com.rev.lms_backend.model.Review;
import com.rev.lms_backend.model.ReviewId;
import com.rev.lms_backend.repository.ClassRepository;
import com.rev.lms_backend.repository.ReviewRepository;
import com.rev.lms_backend.repository.UsersRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.when;

class ReviewServiceTest {

    private ReviewRepository reviewRepository;
    private ClassRepository classRepository;
    private UsersRepository usersRepository;
    private ReviewService reviewService;

    @BeforeEach
    void setUp() {
        reviewRepository = mock(ReviewRepository.class);
        classRepository = mock(ClassRepository.class);
        usersRepository = mock(UsersRepository.class);
        reviewService = new ReviewService(reviewRepository, classRepository, usersRepository);
    }

    @Test
    void createReviewSavesReviewWithServerManagedFields() {
        Review review = new Review();
        review.setUserId(7);
        review.setClassId(12);
        review.setRating(4);
        review.setTeacherScore(5);
        review.setContentScore(4);
        review.setPacingScore(3);
        review.setLikes(10);
        review.setDislikes(2);
        review.setCreatedAt(LocalDate.of(2020, 1, 1));
        review.setModifiedAt(LocalDate.of(2020, 1, 2));

        when(classRepository.existsById(12)).thenReturn(true);
        when(usersRepository.existsById(7)).thenReturn(true);
        when(reviewRepository.save(any(Review.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Review createdReview = reviewService.createReview(review);

        assertEquals(0, createdReview.getLikes());
        assertEquals(0, createdReview.getDislikes());
        assertEquals(LocalDate.now(), createdReview.getCreatedAt());
        assertNull(createdReview.getModifiedAt());
        verify(reviewRepository).save(review);
    }

    @Test
    void createReviewRejectsAnExistingUserClassReview() {
        Review review = new Review();
        review.setUserId(7);
        review.setClassId(12);

        when(classRepository.existsById(12)).thenReturn(true);
        when(usersRepository.existsById(7)).thenReturn(true);
        when(reviewRepository.existsById(new ReviewId(7, 12))).thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> reviewService.createReview(review));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(reviewRepository, never()).save(any(Review.class));
    }

    @Test
    void getReviewByStudentIdAndClassIdReturnsMatchingReview() {
        Review review = new Review();
        review.setUserId(7);
        review.setClassId(12);
        when(reviewRepository.findById(new ReviewId(7, 12)))
                .thenReturn(java.util.Optional.of(review));

        Review result = reviewService.getReviewByStudentIdAndClassId(7, 12);

        assertEquals(review, result);
    }

    @Test
    void getReviewByStudentIdAndClassIdReturnsNullWhenMissing() {
        when(reviewRepository.findById(new ReviewId(7, 12)))
                .thenReturn(java.util.Optional.empty());

        Review result = reviewService.getReviewByStudentIdAndClassId(7, 12);

        assertNull(result);
    }

    @Test
    void updateReviewUpdatesReviewFieldsAndModifiedDate() {
        LocalDate createdAt = LocalDate.of(2020, 1, 1);
        Review existingReview = new Review();
        existingReview.setUserId(7);
        existingReview.setClassId(12);
        existingReview.setRating(2);
        existingReview.setTeacherScore(2);
        existingReview.setContentScore(2);
        existingReview.setPacingScore(2);
        existingReview.setReviewText("Old review");
        existingReview.setLikes(4);
        existingReview.setDislikes(1);
        existingReview.setCreatedAt(createdAt);

        Review changes = new Review();
        changes.setRating(5);
        changes.setTeacherScore(4);
        changes.setContentScore(5);
        changes.setPacingScore(3);
        changes.setReviewText("Updated review");

        when(reviewRepository.findById(new ReviewId(7, 12))).thenReturn(java.util.Optional.of(existingReview));
        when(reviewRepository.save(any(Review.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Review updatedReview = reviewService.updateReview(7, 12, changes);

        assertEquals(7, updatedReview.getUserId());
        assertEquals(12, updatedReview.getClassId());
        assertEquals(5, updatedReview.getRating());
        assertEquals(4, updatedReview.getTeacherScore());
        assertEquals(5, updatedReview.getContentScore());
        assertEquals(3, updatedReview.getPacingScore());
        assertEquals("Updated review", updatedReview.getReviewText());
        // Editing the review resets reactions to its previous content.
        assertEquals(0, updatedReview.getLikes());
        assertEquals(0, updatedReview.getDislikes());
        assertEquals(createdAt, updatedReview.getCreatedAt());
        assertEquals(LocalDate.now(), updatedReview.getModifiedAt());
    }

    @Test
    void updateReviewReturnsNotFoundWhenReviewDoesNotExist() {
        when(reviewRepository.findById(new ReviewId(7, 12))).thenReturn(java.util.Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> reviewService.updateReview(7, 12, new Review()));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(reviewRepository, never()).save(any(Review.class));
    }

    @Test
    void updateReviewReactionSwitchesFromLikeToDislike() {
        Review existingReview = new Review();
        existingReview.setUserId(7);
        existingReview.setClassId(12);
        existingReview.setLikes(4);
        existingReview.setDislikes(1);
        when(reviewRepository.findById(new ReviewId(7, 12)))
                .thenReturn(java.util.Optional.of(existingReview));
        when(reviewRepository.save(any(Review.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Review updatedReview = reviewService.updateReviewReaction(7, 12, "LIKE", "DISLIKE");

        assertEquals(3, updatedReview.getLikes());
        assertEquals(2, updatedReview.getDislikes());
        verify(reviewRepository).save(existingReview);
    }

    @Test
    void updateReviewReactionRejectsAnUnmatchedPreviousReaction() {
        Review existingReview = new Review();
        existingReview.setUserId(7);
        existingReview.setClassId(12);
        existingReview.setLikes(0);
        existingReview.setDislikes(0);
        when(reviewRepository.findById(new ReviewId(7, 12)))
                .thenReturn(java.util.Optional.of(existingReview));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> reviewService.updateReviewReaction(7, 12, "LIKE", null));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(reviewRepository, never()).save(any(Review.class));
    }

    @Test
    void updateReviewReactionRejectsInvalidReactionValues() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> reviewService.updateReviewReaction(7, 12, null, "HEART"));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(reviewRepository, never()).findById(any(ReviewId.class));
    }
}
