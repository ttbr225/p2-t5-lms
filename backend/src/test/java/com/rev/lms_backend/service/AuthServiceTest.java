package com.rev.lms_backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.rev.lms_backend.dto.request.RegisterRequest;
import com.rev.lms_backend.enums.Roles;
import com.rev.lms_backend.repository.UsersRepository;
import com.rev.lms_backend.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

class AuthServiceTest {

    @Test
    void publicRegistrationCannotCreateAdministratorAccounts() {
        UsersRepository usersRepository = mock(UsersRepository.class);
        AuthService authService = new AuthService(
                mock(PasswordEncoder.class),
                usersRepository,
                mock(JwtService.class));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> authService.register(new RegisterRequest(
                        "Avery",
                        "Admin",
                        "admin@example.com",
                        "Passw0rd!",
                        Roles.ADMIN)));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verify(usersRepository, never()).save(org.mockito.ArgumentMatchers.any());
    }
}
