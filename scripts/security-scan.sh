#!/bin/bash
TARGET_IP=$1
TOKEN=$2
DB_PASS=$3
SONAR_URL="http://$TARGET_IP/sonar"

echo "📥 Step 0: Downloading Postgres JDBC Driver for SCA..."
curl -s -L -o postgres-driver.jar https://jdbc.postgresql.org/download/postgresql-42.7.2.jar

echo "🛡️ Step 1: Running SCA (Dependency-Check) against GCP Centralized DB"
# We connect to the Postgres DB on your VM. This skips the 1GB download!
docker run --rm --user root \
  -v "$(pwd):/src" \
  -v "$(pwd)/postgres-driver.jar:/usr/share/dependency-check/plugins/postgres-driver.jar:ro" \
  owasp/dependency-check:latest \
  --project "org-project-scan" \
  --scan /src/apps \
  --format "ALL" \
  --out /src \
  --dbDriverName org.postgresql.Driver \
  --connectionString "jdbc:postgresql://$TARGET_IP:5432/dependency_check?sslmode=disable" \
  --dbUser "postgres" \
  --dbPassword "$DB_PASS" \
  --disableNodeAudit --failOnCVSS 11 || echo "⚠️ SCA Warnings detected."

echo "🔍 Step 2: Running SonarQube Scanner (SAST)"
docker run --rm -e SONAR_TOKEN="$TOKEN" \
  -v "$(pwd):/usr/src" \
  sonarsource/sonar-scanner-cli \
  -Dsonar.projectKey="org-project-scan" \
  -Dsonar.host.url="$SONAR_URL" \
  -Dsonar.token="$TOKEN" \
  -Dsonar.dependencyCheck.xmlReportPath=/usr/src/dependency-check-report.xml \
  -Dsonar.dependencyCheck.htmlReportPath=/usr/src/dependency-check-report.html \
  -Dsonar.sources=apps