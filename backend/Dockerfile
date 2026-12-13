# syntax=docker/dockerfile:1

# ---- Stage 1: Build ----
FROM maven:3.9.6-eclipse-temurin-17 AS build
WORKDIR /app

# Copy pom.xml and download dependencies (cached layer)
COPY pom.xml .
# Maven Central sometimes answers 429 to shared CI runners, so retry with a
# growing pause instead of failing the whole image build.
RUN for attempt in 1 2 3 4 5; do \
      mvn -B -ntp dependency:resolve && exit 0; \
      echo "Maven attempt ${attempt} failed; retrying in $((attempt * 20))s"; \
      sleep $((attempt * 20)); \
    done; exit 1

# Copy source and build (run automated tests in the Maven build stage;
# production runtime stage stays a JRE image without Maven)
COPY src ./src
RUN for attempt in 1 2 3; do \
      mvn -B -ntp package && exit 0; \
      echo "Maven attempt ${attempt} failed; retrying in $((attempt * 20))s"; \
      sleep $((attempt * 20)); \
    done; exit 1

# ---- Stage 2: Run ----
FROM eclipse-temurin:17-jre
ARG APP_VERSION=dev

LABEL org.opencontainers.image.title="smart-heritage-backend" \
      org.opencontainers.image.description="Smart Heritage Spring Boot API" \
      org.opencontainers.image.version="${APP_VERSION}" \
      org.opencontainers.image.source="https://github.com/nahnht27/smart-heritage"

# curl is used by the health check (GET /api/health).
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 app \
    && useradd --uid 10001 --gid app --home-dir /app --no-create-home \
         --shell /usr/sbin/nologin app

WORKDIR /app
COPY --chown=app:app --from=build /app/target/*.jar app.jar

# Run as an unprivileged user; the app only needs to read its jar and write logs.
USER app

EXPOSE 8080

HEALTHCHECK --interval=10s --timeout=5s --start-period=40s --retries=12 \
  CMD curl -fsS http://localhost:8080/api/health || exit 1

ENTRYPOINT ["java", "-jar", "app.jar"]
