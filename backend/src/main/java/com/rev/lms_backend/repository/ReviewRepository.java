package com.rev.lms_backend.repository;

import com.rev.lms_backend.model.Review;
import com.rev.lms_backend.model.ReviewId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, ReviewId> {

    @Query("""
        SELECT r
        FROM Review r
        JOIN Class c ON r.classId = c.classId
        WHERE c.classCategory = (
            SELECT c2.classCategory
            FROM Class c2
            WHERE c2.classId = :classId
        )
    """)
    List<Review> findReviewsByClassCategoryOfClass(@Param("classId") Integer classId);

}
