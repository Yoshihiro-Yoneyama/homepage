ARG BACKEND_IMAGE
FROM ${BACKEND_IMAGE}
ENTRYPOINT ["sh", "-c", "if [ \"$FAIL_TO_START\" = true ]; then exit 1; fi; exec java -jar app.jar"]
