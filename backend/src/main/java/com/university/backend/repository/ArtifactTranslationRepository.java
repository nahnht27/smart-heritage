package com.university.backend.repository;

import com.university.backend.entity.ArtifactTranslation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ArtifactTranslationRepository
        extends JpaRepository<ArtifactTranslation, Integer>,
                JpaSpecificationExecutor<ArtifactTranslation> {

    // The admin list shows the artifact name and production disables
    // open-in-view, so the association is fetched together with the page.
    @Override
    @EntityGraph(attributePaths = "artifact")
    Page<ArtifactTranslation> findAll(Specification<ArtifactTranslation> spec, Pageable pageable);

    @EntityGraph(attributePaths = "artifact")
    Optional<ArtifactTranslation> findByArtifact_ArtifactIdAndLanguage(Integer artifactId, String language);
}
