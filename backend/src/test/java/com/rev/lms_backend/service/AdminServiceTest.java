package com.rev.lms_backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.rev.lms_backend.dto.request.CreateAdminRequest;
import com.rev.lms_backend.enums.Roles;
import com.rev.lms_backend.model.ClassModel;
import com.rev.lms_backend.model.Notification;
import com.rev.lms_backend.model.Review;
import com.rev.lms_backend.model.Users;
import com.rev.lms_backend.repository.ClassRepository;
import com.rev.lms_backend.repository.NotifRepository;
import com.rev.lms_backend.repository.ReviewRepository;
import com.rev.lms_backend.repository.UsersRepository;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

class AdminServiceTest {

    private UsersRepository usersRepository;
    private ClassRepository classRepository;
    private ReviewRepository reviewRepository;
    private NotifRepository notifRepository;
    private JdbcTemplate jdbcTemplate;
    private PasswordEncoder passwordEncoder;
    private SimpleMeterRegistry meterRegistry;
    private AdminService adminService;

    @BeforeEach
    void setUp() {
        usersRepository = org.mockito.Mockito.mock(UsersRepository.class);
        classRepository = org.mockito.Mockito.mock(ClassRepository.class);
        reviewRepository = org.mockito.Mockito.mock(ReviewRepository.class);
        notifRepository = org.mockito.Mockito.mock(NotifRepository.class);
        jdbcTemplate = org.mockito.Mockito.mock(JdbcTemplate.class);
        passwordEncoder = org.mockito.Mockito.mock(PasswordEncoder.class);
        meterRegistry = new SimpleMeterRegistry();
        adminService = new AdminService(
                usersRepository,
                classRepository,
                reviewRepository,
                notifRepository,
                jdbcTemplate,
                passwordEncoder,
                meterRegistry);
    }

    @Test
    void dashboardRequiresAnAdministrator() {
        Users teacher = user(2, Roles.TEACHER, "Taylor", "Teacher");
        when(usersRepository.findByEmail("teacher@example.com")).thenReturn(Optional.of(teacher));

        assertThrows(
                ResponseStatusException.class,
                () -> adminService.getDashboard("teacher@example.com"));
    }

    @Test
    void createAdminHashesPasswordAndRecordsCreator() {
        Users actor = user(1, Roles.ADMIN, "Avery", "Admin");
        when(usersRepository.findByEmail("admin@example.com")).thenReturn(Optional.of(actor));
        when(usersRepository.existsByEmailIgnoreCase("newadmin@example.com")).thenReturn(false);
        when(passwordEncoder.encode("Passw0rd!")).thenReturn("encoded-password");
        when(usersRepository.save(any(Users.class))).thenAnswer(invocation -> {
            Users saved = invocation.getArgument(0);
            saved.setUserId(8);
            return saved;
        });

        var response = adminService.createAdmin(
                "admin@example.com",
                new CreateAdminRequest("New", "Admin", " NewAdmin@Example.com ", "Passw0rd!"));

        assertEquals(8, response.userId());
        assertEquals("newadmin@example.com", response.email());
        assertEquals(Roles.ADMIN, response.role());
        var captor = org.mockito.ArgumentCaptor.forClass(Users.class);
        verify(usersRepository).save(captor.capture());
        assertEquals(Roles.ADMIN, captor.getValue().getRoles());
        assertEquals(1, captor.getValue().getCreatedBy());
        assertEquals("encoded-password", captor.getValue().getPassword());
    }

    @Test
    void dashboardCombinesMetricsTrafficAndAuditEvents() {
        Users admin = user(1, Roles.ADMIN, "Avery", "Admin");
        Users student = user(2, Roles.STUDENT, "Sam", "Student");
        student.setCreatedAt(LocalDate.of(2026, 1, 2));
        student.setCreatedBy(1);
        when(usersRepository.findByEmail("admin@example.com")).thenReturn(Optional.of(admin));
        when(usersRepository.findAll()).thenReturn(List.of(admin, student));

        ClassModel course = new ClassModel();
        course.setClassId(7);
        course.setClassName("Java Basics");
        course.setCreatedAt(LocalDate.of(2026, 1, 3));
        course.setCreatedBy(1);
        when(classRepository.findAll()).thenReturn(List.of(course));
        when(classRepository.count()).thenReturn(1L);

        Review review = new Review();
        review.setUserId(2);
        review.setClassId(7);
        review.setCreatedAt(LocalDate.of(2026, 1, 4));
        when(reviewRepository.findAll()).thenReturn(List.of(review));
        when(reviewRepository.count()).thenReturn(1L);

        Notification notification = new Notification(
                "Notice", "Message", null, null, 1);
        when(notifRepository.findAll()).thenReturn(List.of(notification));
        when(notifRepository.count()).thenReturn(1L);
        when(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM student_classes", Long.class))
                .thenReturn(3L);
        when(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM assessments", Long.class))
                .thenReturn(4L);
        meterRegistry.timer(
                "http.server.requests",
                "method", "GET",
                "uri", "/api/admin/dashboard",
                "status", "200").record(java.time.Duration.ofMillis(4));

        var response = adminService.getDashboard("admin@example.com");

        assertEquals(2, response.metrics().totalUsers());
        assertEquals(1, response.metrics().admins());
        assertEquals(3, response.metrics().enrollments());
        assertEquals(4, response.metrics().assessments());
        assertEquals(1, response.metrics().httpRequestsSinceStartup());
        assertEquals(1, response.trafficEndpoints().size());
        assertEquals(3, response.auditEvents().size());
        assertEquals("Sam Student", response.auditEvents().getFirst().actorName());
        assertEquals(Instant.parse("2026-01-04T00:00:00Z"),
                response.auditEvents().getFirst().occurredAt());
    }

    private Users user(int id, Roles role, String firstName, String lastName) {
        Users user = new Users();
        user.setUserId(id);
        user.setEmail(role.name().toLowerCase() + "@example.com");
        user.setRoles(role);
        user.setFirstName(firstName);
        user.setLastName(lastName);
        return user;
    }
}
