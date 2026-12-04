package com.rev.lms_backend.service;

import com.rev.lms_backend.model.*;
import com.rev.lms_backend.repository.*;
import org.springframework.stereotype.Service;
import com.rev.lms_backend.dto.*;

import java.util.List;
import java.util.Optional;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;

    private final ClassRepository classRepository;

    private final UsersRepository usersRepository;

    public ReviewService(ReviewRepository reviewRepository, ClassRepository classRepository,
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

                ClassModel clazz = classRepository.getReferenceById(review.getClassId());
                Users student = usersRepository.getReferenceById(review.getUserId());
                Users teacher = usersRepository.getReferenceById(clazz.getTeacherId());
                String studentName = student.getFirstName()+" "+student.getLastName();
                String teacherName = teacher.getFirstName()+" "+teacher.getLastName();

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