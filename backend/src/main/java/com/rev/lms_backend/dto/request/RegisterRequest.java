package com.rev.lms_backend.dto.request;

public record RegisterRequest(
    String firstName,
    String lastName,
    String email,
    String password,
    Role role
) {}
