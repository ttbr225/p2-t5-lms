package com.rev.lms_backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.rev.lms_backend.dto.request.RegisterRequest;

import io.swagger.v3.oas.annotations.parameters.RequestBody;

@RestController 
@RequestMapping("/api/auth") 
public class authController {
    
    @PostMapping("register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        return new ResponseEntity<>(null);
    }
}
