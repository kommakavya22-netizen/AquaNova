package com.aquanova.exception;

import lombok.Getter;

import java.util.Collections;
import java.util.List;

@Getter
public class BusinessValidationException extends RuntimeException {
    private final List<String> details;

    public BusinessValidationException(String message) {
        super(message);
        this.details = Collections.emptyList();
    }

    public BusinessValidationException(String message, List<String> details) {
        super(message);
        this.details = details == null ? Collections.emptyList() : details;
    }
}
