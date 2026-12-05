package com.rev.lms_backend.dto;

import com.rev.lms_backend.enums.Audience;
import com.rev.lms_backend.model.Notification;
import com.rev.lms_backend.enums.NotificationType;

import java.time.Instant;

/** One item in a teacher/admin's "Sent" list, with delivery stats. */
public record SentNotifResponse(
        Integer id,
        String title,
        String message,
        NotificationType type,
        Audience audienceType,
        Integer targetUserId,
        Integer targetClassId,
        String targetRole,
        Instant createdAt,
        long recipientCount,
        long readCount
) {
    public static SentNotifResponse from(Notification n, long recipientCount, long readCount) {
        return new SentNotifResponse(n.getId(), n.getTitle(), n.getMessage(), n.getType(),
                n.getAudience(), n.getTargetUserId(), n.getTargetClassId(), n.getTargetRole().toString(),
                n.getCreatedAt(), recipientCount, readCount);
    }
}
