package com.university.backend.dto;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.university.backend.entity.Artifact;
import com.university.backend.entity.ArtifactTranslation;

public class ArtifactResponse {

    private Integer artifactId;
    private Integer siteId;
    private String siteName;
    private String name;
    private String description;

    // Only present when ?lang= matched a stored translation, so the default
    // response (no lang, or no translation for that lang) keeps its old shape.
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String language;

    public ArtifactResponse() {
    }

    public ArtifactResponse(
            Integer artifactId,
            Integer siteId,
            String siteName,
            String name,
            String description) {
        this.artifactId = artifactId;
        this.siteId = siteId;
        this.siteName = siteName;
        this.name = name;
        this.description = description;
    }

    public static ArtifactResponse fromEntity(Artifact artifact) {
        return new ArtifactResponse(
                artifact.getArtifactId(),
                artifact.getHeritageSite().getSiteId(),
                artifact.getHeritageSite().getName(),
                artifact.getName(),
                artifact.getDescription()
        );
    }

    /**
     * Artifact with its translated name/description. A translation without a
     * description keeps the original description rather than blanking it.
     */
    public static ArtifactResponse fromEntity(
            Artifact artifact,
            ArtifactTranslation translation) {
        ArtifactResponse response = fromEntity(artifact);
        response.setName(translation.getName());

        String translatedDescription = translation.getDescription();
        if (translatedDescription != null && !translatedDescription.isBlank()) {
            response.setDescription(translatedDescription);
        }
        response.setLanguage(translation.getLanguage());
        return response;
    }

    public Integer getArtifactId() {
        return artifactId;
    }

    public void setArtifactId(Integer artifactId) {
        this.artifactId = artifactId;
    }

    public Integer getSiteId() {
        return siteId;
    }

    public void setSiteId(Integer siteId) {
        this.siteId = siteId;
    }

    public String getSiteName() {
        return siteName;
    }

    public void setSiteName(String siteName) {
        this.siteName = siteName;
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

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }
}
