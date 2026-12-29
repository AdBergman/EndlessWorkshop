# ---------- Stage 1: Build frontend ----------
FROM node:24.24.0 AS frontend-build
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./

RUN npm run build

# ---------- Stage 2: Build backend ----------
FROM eclipse-temurin:25-jdk-alpine AS backend-build
WORKDIR /app

# Copy only poms first for better layer caching
COPY .mvn .mvn
COPY mvnw ./
COPY pom.xml ./
COPY core/pom.xml core/pom.xml
COPY gamefile/pom.xml gamefile/pom.xml
COPY api/pom.xml api/pom.xml
COPY app/pom.xml app/pom.xml

RUN chmod +x mvnw

# Copy sources
COPY core ./core
COPY gamefile ./gamefile
COPY api ./api
COPY app ./app

# Frontend build output into Spring Boot static resources
COPY --from=frontend-build /app/frontend/dist ./app/src/main/resources/static

# Build the backend (single runnable jar ends up in app/target/)
RUN ./mvnw -B clean package -DskipTests

# ---------- Stage 3: Run Spring Boot ----------
FROM eclipse-temurin:25-jre AS runtime
WORKDIR /app

# Copy the built jar regardless of version -> stable filename in runtime image
COPY --from=backend-build /app/app/target/*.jar ./app.jar

EXPOSE 8080

# JAVA_OPTS comes from release/server.sh, which starts the container
ENTRYPOINT ["sh","-c","exec java $JAVA_OPTS -jar app.jar"]
