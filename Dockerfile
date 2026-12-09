FROM node:24-alpine AS web
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend .
RUN npx expo export --platform web

FROM eclipse-temurin:25-jdk AS build
WORKDIR /src
COPY backend/.mvn .mvn
COPY backend/mvnw backend/pom.xml ./
RUN ./mvnw -q dependency:go-offline
COPY backend/src src
COPY frontend/src/i18n src/main/resources/i18n
COPY --from=web /src/dist src/main/resources/static
RUN ./mvnw -q package -DskipTests

FROM eclipse-temurin:25-jre
ENV TZ=Europe/Copenhagen
WORKDIR /app
COPY --from=build /src/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
