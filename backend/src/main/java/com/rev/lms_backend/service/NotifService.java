package com.rev.lms_backend.service;

import java.util.Set;

import org.springframework.stereotype.Service;

import com.rev.lms_backend.enums.Audience;
import com.rev.lms_backend.enums.NotificationType;
import com.rev.lms_backend.model.NotifRecipient;
import com.rev.lms_backend.model.Notification;
import com.rev.lms_backend.repository.NotifRecipientRepository;
import com.rev.lms_backend.repository.NotifRepository;

import jakarta.transaction.Transactional;

@Service
public class NotifService implements NotifPublisher {
    private static final Set<NotificationType> GRADE_POSTED_TYPES = 
            Set.of(NotificationType.ASSESSMENT_SCORE, NotificationType.ENROLLMENT);

    private final NotifRepository notifRepository;
    private final NotifRecipientRepository notifRecipientRepository;
    private final RecipientDirectory recipientDirectory;

    public NotifService(NotifRepository notifRepository, NotifRecipientRepository notifRecipientRepository, 
                        RecipientDirectory recipientDirectory) {
        this.notifRepository = notifRepository;
        this.notifRecipientRepository = notifRecipientRepository;
        this.recipientDirectory = recipientDirectory;
    }

    @Override
    @Transactional 
    public void notifyGradePosted(Integer studentId, String assessmentName, int pointGrade, int pointTotal) {
        long percent = pointTotal > 0 ? Math.round(pointGrade * 100.0 / pointTotal) : 0;
        sendSystemNotification(studentId, NotificationType.ASSESSMENT_SCORE, 
                "Grade Posted: " + assessmentName,
                "You scored %d / %d (%d%%) on %s".formatted(pointGrade, pointTotal, percent, assessmentName));
    }

    @Override 
    @Transactional 
    public void notifyEnrolled(Integer studentId, String className) {
        sendSystemNotification(studentId, NotificationType.ENROLLMENT, 
                "Enrolled in Class: " + className,
                "You have been enrolled in %s".formatted(className));
    }

    private void sendSystemNotification(Integer studentId, NotificationType type, String title, String body) {
        var notif = new Notification(title, body, type, Audience.USER, null);
        notif.setTargetUserId(studentId);
        notifRepository.save(notif);
        notifRecipientRepository.save(new NotifRecipient(notif, studentId));
    }

    
}
