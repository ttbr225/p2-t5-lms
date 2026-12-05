package com.rev.lms_backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.util.matcher.RequestMatcher;

@Configuration
public class SecurityConfiguration {

    private static final RequestMatcher REVIEW_WRITE_REQUESTS = request -> {
        String method = request.getMethod();
        String path = request.getServletPath();

        return ("POST".equals(method) && "/api/reviews".equals(path))
                || ("PUT".equals(method)
                        && (path.matches("/api/reviews/[^/]+/[^/]+")
                                || path.matches("/api/reviews/reaction/[^/]+/[^/]+")));
    };

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.ignoringRequestMatchers(REVIEW_WRITE_REQUESTS))
                .authorizeHttpRequests(authorize -> authorize.anyRequest().authenticated())
                .httpBasic(Customizer.withDefaults())
                .build();
    }
}
