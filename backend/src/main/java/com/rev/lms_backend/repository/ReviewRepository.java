package com.rev.lms_backend.repository;

import com.rev.lms_backend.model.Review;
import com.rev.lms_backend.model.ReviewId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, ReviewId> {

    // "Category" groups the same class across iterations (e.g. Calc I 2026 and
    // Calc I 2027), so all three queries span the category: a class shows the
    // reviews — and the average rating — accumulated across every iteration of it.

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
    List<Review> findByClassId(@Param("classId") Integer classId);

    @Query("""
        SELECT AVG(r.rating)
        FROM Review r
        JOIN Class c ON r.classId = c.classId
        WHERE c.classCategory = (
            SELECT c2.classCategory
            FROM Class c2
            WHERE c2.classId = :classId
        )
    """)
    Double averageRatingByClassId(@Param("classId") Integer classId);

    @Query("""
        SELECT COUNT(r)
        FROM Review r
        JOIN Class c ON r.classId = c.classId
        WHERE c.classCategory = (
            SELECT c2.classCategory
            FROM Class c2
            WHERE c2.classId = :classId
        )
    """)
    long countByClassId(@Param("classId") Integer classId);

}
