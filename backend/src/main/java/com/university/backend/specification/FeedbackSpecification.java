package com.university.backend.specification;

import com.university.backend.entity.Feedback;
import com.university.backend.entity.FeedbackStatus;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public final class FeedbackSpecification {

    private FeedbackSpecification() {
    }

    public static Specification<Feedback> filter(
            FeedbackStatus status,
            Integer artifactId,
            Integer rating) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (artifactId != null) {
                predicates.add(cb.equal(root.get("artifact").get("artifactId"), artifactId));
            }
            if (rating != null) {
                predicates.add(cb.equal(root.get("rating"), rating));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
