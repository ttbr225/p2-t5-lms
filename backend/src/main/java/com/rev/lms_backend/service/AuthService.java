package com.rev.lms_backend.service;

import org.springframework.boot.security.autoconfigure.SecurityProperties.User;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import com.rev.lms_backend.model.Users;
import com.rev.lms_backend.repository.UsersRepository;
import com.rev.lms_backend.dto.request.LoginRequest;
import com.rev.lms_backend.dto.request.RegisterRequest;
import com.rev.lms_backend.dto.response.RegisterResponse;

@Service 
public class AuthService {
        private final PasswordEncoder passwordEncoder;
        private final UsersRepository usersRepository;

    public AuthService(PasswordEncoder passwordEncoder, UsersRepository usersRepository) {
        this.passwordEncoder = passwordEncoder;
        this.usersRepository = usersRepository;
    }

    public RegisterResponse register(RegisterRequest request) {

        Users user = new Users();
        String hashedPassword = passwordEncoder.encode(request.password());

        user.setFirstName(request.firstName());
        user.setLastName(request.lastName());
        user.setEmail(request.email());
        user.setRoles(request.role());
        user.setPassword(hashedPassword);

        Users savedUser = usersRepository.save(user);

        return new RegisterResponse(
            savedUser.getUserId(),
            savedUser.getFirstName(),
            savedUser.getLastName(),
            savedUser.getEmail(),
            savedUser.getRoles().name()
        );
    }
    
    public void login(LoginRequest request) {
        Users user = usersRepository.findByEmail(request.email())
            .orElseThrow(() -> new RuntimeException("Invalid credentials"));

        if (!passwordEncoder.matches(
            request.password(),
            user.getPassword()
        )) {
            throw new RuntimeException("Invalid credentials");
        }

        // Authentication successful.
        // Next: generate JWT.
    }
}
