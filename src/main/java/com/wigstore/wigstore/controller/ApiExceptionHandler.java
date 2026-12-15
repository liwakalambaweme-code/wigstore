package com.wigstore.wigstore.controller;

import com.wigstore.wigstore.model.LogLevel;
import com.wigstore.wigstore.service.SystemLogService;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import java.io.IOException;
import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    private final SystemLogService systemLog;

    public ApiExceptionHandler(SystemLogService systemLog) {
        this.systemLog = systemLog;
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> badRequest(IllegalArgumentException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", e.getMessage()));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>> conflict(IllegalStateException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", e.getMessage()));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, String>> tooLarge(MaxUploadSizeExceededException e) {
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
                .body(Map.of("error", "Image is too large (maximum 5MB)"));
    }

    @ExceptionHandler(IOException.class)
    public ResponseEntity<Map<String, String>> fileError(IOException e, HttpServletRequest request) {
        log.error("File error on {} {}", request.getMethod(), request.getRequestURI(), e);
        systemLog.record(LogLevel.ERROR, "Files",
                "Could not save or delete a file on " + request.getMethod() + " " + request.getRequestURI()
                + ": " + e.getMessage());
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Could not save the file, please try again"));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> unreadable(HttpMessageNotReadableException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", "The request body is missing or is not valid JSON, check the fields and spelling"));
    }

    @ExceptionHandler(MissingRequestHeaderException.class)
    public ResponseEntity<Map<String, String>> missingHeader(MissingRequestHeaderException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", "Missing header: " + e.getHeaderName()));
    }

    // Anything we did not expect: a real bug or a broken part. Written to the master's activity log
    // so the owner finds out without watching the backend window.
    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> unexpected(RuntimeException e, HttpServletRequest request) {
        if (e instanceof ErrorResponse spring) {        // Spring's own answers (404, 405, 415...) keep their status
            return ResponseEntity.status(spring.getStatusCode()).body(Map.of("error", "Request failed"));
        }
        if (e instanceof TypeMismatchException) {       // e.g. a word where a number was expected
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "A value in the request has the wrong type"));
        }
        log.error("Unexpected error on {} {}", request.getMethod(), request.getRequestURI(), e);
        systemLog.record(LogLevel.ERROR, "Server",
                request.getMethod() + " " + request.getRequestURI() + " failed: "
                + e.getClass().getSimpleName() + (e.getMessage() == null ? "" : ": " + e.getMessage()));
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Something went wrong on our side. Please try again."));
    }
}
