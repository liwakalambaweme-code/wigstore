package com.wigstore.wigstore.service.rate;

// Thrown when the clerk comes back empty-handed. It extends RuntimeException so callers
// are not forced to write try/catch everywhere; only the chalkboard (the service) handles it.
public class RateUnavailableException extends RuntimeException {

    public RateUnavailableException(String message) {
        super(message);
    }

    public RateUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
