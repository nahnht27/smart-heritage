package com.university.backend.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Translated name/description of one artifact in one language (S7-M4-02).
 *
 * <p>The original-language text stays on {@link Artifact}; a row here only
 * exists for languages that have actually been translated. (artifact, language)
 * is unique, so the admin API can upsert by that pair.
 */
@Entity
@Table(
        name = "artifact_translation",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_artifact_translation_artifact_language",
                columnNames = {"artifact_id", "language"}))
public class ArtifactTranslation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Integer id;

    // Mirrors ON DELETE CASCADE in V7 so the H2 schema used by unit tests
    // behaves like PostgreSQL when an artifact is removed.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "artifact_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Artifact artifact;

    @Column(name = "language", nullable = false, length = 16)
    private String language;

    @Column(name = "name", nullable = false, length = 255)
    private String name;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public ArtifactTranslation() {
    }

    // Hibernate calls @PreUpdate only when a field actually changed, so
    // re-sending an identical PUT leaves updated_at untouched (idempotent).
    // Truncated to microseconds because the column is timestamp(6): otherwise
    // the value returned right after a save (nanoseconds) would differ from the
    // one read back from the database.
    @PrePersist
    @PreUpdate
    protected void touch() {
        updatedAt = Instant.now().truncatedTo(ChronoUnit.MICROS);
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public Artifact getArtifact() {
        return artifact;
    }

    public void setArtifact(Artifact artifact) {
        this.artifact = artifact;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
