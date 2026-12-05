package com.rev.lms_backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.rev.lms_backend.dto.request.LoginRequest;
import com.rev.lms_backend.dto.request.RegisterRequest;
import com.rev.lms_backend.dto.response.RegisterResponse;
import com.rev.lms_backend.model.Users;
import com.rev.lms_backend.service.AuthService;
import com.rev.lms_backend.repository.UsersRepository;

import org.springframework.web.bind.annotation.RequestBody;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth") 
public class AuthController {

    private final AuthService authService;
    private final PasswordEncoder passwordEncoder;
    private final UsersRepository usersRepository;


    public AuthController(AuthService authService, PasswordEncoder passwordEncoder, UsersRepository usersRepository) {
        this.authService = authService;
        this.passwordEncoder = passwordEncoder;
        this.usersRepository = usersRepository;
    }
    
    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {
        System.out.println("REGISTER ENDPOINT REACHED");

        RegisterResponse response = authService.register(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }


    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        authService.login(request);

        return ResponseEntity.ok("Login successful");
    }
}
