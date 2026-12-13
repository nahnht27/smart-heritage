package com.university.backend.specification;

import com.university.backend.entity.Artifact;
import com.university.backend.entity.ArtifactTranslation;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public final class ArtifactTranslationSpecification {

    private ArtifactTranslationSpecification() {
    }

    /**
     * Existing translations. {@code keyword} matches the translated name or the
     * original artifact name, case-insensitively.
     */
    public static Specification<ArtifactTranslation> filter(
            Integer artifactId,
            String language,
            String keyword) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (artifactId != null) {
                predicates.add(cb.equal(root.get("artifact").get("artifactId"), artifactId));
            }
            if (language != null) {
                predicates.add(cb.equal(root.get("language"), language));
            }
            if (keyword != null) {
                String pattern = "%" + keyword.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("artifact").get("name")), pattern)));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    /**
     * Artifacts that have NO translation in {@code language} yet
     * (the "missing translation" view).
     */
    public static Specification<Artifact> missingLanguage(
            Integer artifactId,
            String language,
            String keyword) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            Subquery<Integer> translated = query.subquery(Integer.class);
            Root<ArtifactTranslation> translation = translated.from(ArtifactTranslation.class);
            translated.select(translation.get("id")).where(
                    cb.equal(translation.get("artifact").get("artifactId"), root.get("artifactId")),
                    cb.equal(translation.get("language"), language));
            predicates.add(cb.not(cb.exists(translated)));

            if (artifactId != null) {
                predicates.add(cb.equal(root.get("artifactId"), artifactId));
            }
            if (keyword != null) {
                predicates.add(cb.like(cb.lower(root.get("name")), "%" + keyword.toLowerCase() + "%"));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
