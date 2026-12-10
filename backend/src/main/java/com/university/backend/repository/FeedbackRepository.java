package com.university.backend.repository;

import com.university.backend.entity.Feedback;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface FeedbackRepository extends JpaRepository<Feedback, Integer>, JpaSpecificationExecutor<Feedback> {

    @Override
    @EntityGraph(attributePaths = "artifact")
    Page<Feedback> findAll(Specification<Feedback> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = "artifact")
    Optional<Feedback> findById(Integer id);
}
