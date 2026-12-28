# Multi-stage build for Veylora by APPLETTEK Java 21 Spring Boot REST API
FROM maven:3.9.9-eclipse-temurin-21 AS builder
WORKDIR /workspace

# Cache Maven dependencies before copying application source.
# Each step tries Google's Maven Central mirror first, then Maven Central itself (which can answer 429).
COPY pom.xml maven-mirror-settings.xml ./
RUN for i in 1 2 3; do \
      mvn -B -q -s maven-mirror-settings.xml dependency:go-offline && break; \
      mvn -B -q dependency:go-offline && break; \
      echo "dependency download failed, retry $i"; sleep 30; \
    done; true

COPY src ./src
RUN for i in 1 2 3; do \
      mvn -B -s maven-mirror-settings.xml -DskipTests package && exit 0; \
      mvn -B -DskipTests package && exit 0; \
      echo "build failed, retry $i"; sleep 30; \
    done; exit 1

FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app

# Create unprivileged runtime user
RUN addgroup -S veylora && adduser -S veylora -G veylora

COPY --from=builder /workspace/target/*.jar /app/app.jar
RUN chown -R veylora:veylora /app

USER veylora

ENV PORT=8080
ENV SERVER_PORT=8080
ENV SPRING_PROFILES_ACTIVE=prod

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${SERVER_PORT}/actuator/health | grep -q '"status":"UP"' || exit 1

ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
