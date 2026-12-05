
package com.rev.lms_backend.service;

import com.rev.lms_backend.model.*;
import com.rev.lms_backend.repository.*;
import org.springframework.stereotype.Service;
import com.rev.lms_backend.dto.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ClassRepository classRepository;
    private final UsersRepository usersRepository;

    public ReviewService(
            ReviewRepository reviewRepository,
            ClassRepository classRepository,
            UsersRepository usersRepository
    ) {
        this.reviewRepository = reviewRepository;
        this.classRepository = classRepository;
        this.usersRepository = usersRepository;
    }

    public List<ReviewDTO> getReviewsForClass(Integer classId) {

        List<Review> reviews =
                reviewRepository.findByClassId(classId);

        return reviews.stream()
            .map(review -> {

                ClassModel clazz =
                        classRepository.getReferenceById(review.getClassId());

                Users student =
                        usersRepository.getReferenceById(review.getUserId());

                Users teacher =
                        usersRepository.getReferenceById(clazz.getTeacherId());

                String studentName =
                        student.getFirstName() + " " + student.getLastName();

                String teacherName =
                        teacher.getFirstName() + " " + teacher.getLastName();

                return new ReviewDTO(
                    review.getUserId(),
                    review.getClassId(),
                    clazz.getClassName(),
                    teacherName,
                    review.getRating(),
                    review.getTeacherScore(),
                    review.getContentScore(),
                    review.getPacingScore(),
                    review.getReviewText(),
                    review.getLikes(),
                    review.getDislikes(),
                    studentName,
                    review.getCreatedAt(),
                    review.getModifiedAt(),
                    null
                );
            })
            .toList();
    }

    public Review getReviewByStudentIdAndClassId(
            Integer studentId,
            Integer classId
    ) {
        ReviewId reviewId = new ReviewId(studentId, classId);

        return reviewRepository.findById(reviewId).orElse(null);
    }

    public Review createReview(Review review) {

        if (!classRepository.existsById(review.getClassId())) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Class not found"
            );
        }

        if (!usersRepository.existsById(review.getUserId())) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "User not found"
            );
        }

        ReviewId reviewId =
                new ReviewId(review.getUserId(), review.getClassId());

        if (reviewRepository.existsById(reviewId)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Review already exists for this user and class"
            );
        }

        review.setLikes(0);
        review.setDislikes(0);
        review.setCreatedAt(LocalDate.now());
        review.setModifiedAt(null);

        return reviewRepository.save(review);
    }

    public Review updateReview(
            Integer userId,
            Integer classId,
            Review review
    ) {
        ReviewId reviewId = new ReviewId(userId, classId);

        Review existingReview = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Review not found"
                ));

        existingReview.setRating(review.getRating());
        existingReview.setTeacherScore(review.getTeacherScore());
        existingReview.setContentScore(review.getContentScore());
        existingReview.setPacingScore(review.getPacingScore());
        existingReview.setReviewText(review.getReviewText());
        existingReview.setModifiedAt(LocalDate.now());

        return reviewRepository.save(existingReview);
    }

    public void deleteReview(Integer id) {
        // TODO
    }
}
