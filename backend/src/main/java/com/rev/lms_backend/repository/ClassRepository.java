package com.rev.lms_backend.repository;

import com.rev.lms_backend.model.ClassModel;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClassRepository extends JpaRepository<ClassModel, Integer> {
}
