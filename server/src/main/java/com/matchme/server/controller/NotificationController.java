package com.matchme.server.controller;

import com.matchme.server.entity.Notification;
import com.matchme.server.entity.User;
import com.matchme.server.service.NotificationService;
import com.matchme.server.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class NotificationController {

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private UserService userService;

    @GetMapping("/notifications")
    public ResponseEntity<List<Notification>> getNotifications() {
        try {
            // Get current user ID from security context
            Long currentUserId = getCurrentUserId(); // You'll need to implement this
            List<Notification> notifications = notificationService.getUserNotifications(currentUserId);
            return ResponseEntity.ok(notifications);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/notifications/unread")
    public ResponseEntity<List<Notification>> getUnreadNotifications() {
        try {
            Long currentUserId = getCurrentUserId();
            List<Notification> notifications = notificationService.getUnreadNotifications(currentUserId);
            return ResponseEntity.ok(notifications);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/notifications/count")
    public ResponseEntity<Map<String, Long>> getUnreadNotificationCount() {
        try {
            Long currentUserId = getCurrentUserId();
            long count = notificationService.getUnreadNotificationCount(currentUserId);
            return ResponseEntity.ok(Map.of("count", count));
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/notifications/{notificationId}/read")
    public ResponseEntity<Void> markNotificationAsRead(@PathVariable Long notificationId) {
        try {
            Long currentUserId = getCurrentUserId();
            notificationService.markNotificationAsRead(notificationId, currentUserId);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/notifications/read-all")
    public ResponseEntity<Void> markAllNotificationsAsRead() {
        try {
            Long currentUserId = getCurrentUserId();
            notificationService.markAllNotificationsAsRead(currentUserId);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/notifications/read")
    public ResponseEntity<Void> deleteReadNotifications() {
        try {
            Long currentUserId = getCurrentUserId();
            notificationService.deleteReadNotifications(currentUserId);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    // Helper method to get current user ID
    private Long getCurrentUserId() {
        User currentUser = userService.getCurrentUser();
        return currentUser.getId();
    }
}
