package com.meetingtaskpanner_backend.service;

import com.meetingtaskpanner_backend.dto.PagedResponseDTO;
import com.meetingtaskpanner_backend.entity.Notification;
import com.meetingtaskpanner_backend.repository.NotificationRepository;
import com.meetingtaskpanner_backend.repository.UserRepository;
import com.meetingtaskpanner_backend.util.PageMapper;
import com.meetingtaskpanner_backend.util.PaginationUtils;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<Notification> getMyNotifications() {
        Long userId = getCurrentUserId();
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public PagedResponseDTO<Notification> getMyNotifications(int page, int size) {
        Long userId = getCurrentUserId();
        return PageMapper.toPagedResponse(notificationRepository.findByUserIdOrderByCreatedAtDesc(
                userId,
                PaginationUtils.createPageable(page, size, "createdAt", Sort.Direction.DESC)
        ));
    }

    @Transactional(readOnly = true)
    public long getUnreadCount() {
        Long userId = getCurrentUserId();
        return notificationRepository.countUnreadByUserId(userId);
    }

    @Transactional
    public void markAsRead(Long notificationId) {
        notificationRepository.findById(notificationId).ifPresent(n -> {
            if (n.getUserId().equals(getCurrentUserId())) {
                n.setRead(true);
                notificationRepository.save(n);
            }
        });
    }

    @Transactional
    public void markAllAsRead() {
        notificationRepository.markAllAsReadByUserId(getCurrentUserId());
    }

    @Transactional
    public void createNotification(Long userId, String title, String message, String type, Long resourceId) {
        Notification notification = new Notification(userId, title, message, type, resourceId);
        notificationRepository.save(notification);
    }

    @Transactional
    public void notifyMeetingScheduled(Long meetingId, List<Long> attendeeIds, String title, java.time.LocalDate date, java.time.LocalTime time) {
        String dateStr = date.format(DateTimeFormatter.ofPattern("dd MMM yyyy"));
        String timeStr = time.format(DateTimeFormatter.ofPattern("HH:mm"));
        String message = String.format("Session scheduled for %s at %s. Participation requested.", dateStr, timeStr);

        for (Long attendeeId : attendeeIds) {
            createNotification(attendeeId, "Meeting: " + title, message, "MEETING", meetingId);
        }
    }

    @Transactional
    public void notifyTaskAssigned(Long taskId, List<Long> assignedUserIds, String taskTitle, String meetingTitle) {
        String message = String.format("New Task Assigned: '%s' from Session '%s'. Action required.", taskTitle, meetingTitle);

        for (Long userId : assignedUserIds) {
            createNotification(userId, "Task Assignment", message, "TASK", taskId);
        }
    }

    private Long getCurrentUserId() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .map(com.meetingtaskpanner_backend.entity.User::getId)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
