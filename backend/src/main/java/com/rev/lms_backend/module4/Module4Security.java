package com.rev.lms_backend.module4;

import com.rev.lms_backend.repository.UsersRepository;
import com.rev.lms_backend.security.JwtAuthenticationFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
class Module4Security {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    Module4Security(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    UserDetailsService module4Users(UsersRepository users) {
        return email -> users.findByEmail(email)
            .map(user -> User.withUsername(user.getEmail())
                .password(user.getPassword())
                .roles(user.getRoles().name())
                .build())
            .orElseThrow(() -> new UsernameNotFoundException("Account not found"));
    }

    @Bean
    BCryptPasswordEncoder module4PasswordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    @Order(1)
    SecurityFilterChain module4Api(HttpSecurity http) throws Exception {
        return http.securityMatcher("/api/courses", "/api/v1/module4/**", "/api/v1/assessments/*/attempts")
            .authorizeHttpRequests(rules -> rules
                .requestMatchers(HttpMethod.GET, "/api/courses").permitAll()
                .requestMatchers("/api/v1/module4/teacher/**").hasRole("TEACHER")
                .anyRequest().hasRole("STUDENT"))
            // Uses the same session cookie and CORS policy as the rest of the application.
            .cors(Customizer.withDefaults())
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .httpBasic(Customizer.withDefaults())
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
            .build();
    }

}
