package com.matchme.server.service;

import com.matchme.server.entity.Notification;
import com.matchme.server.entity.User;
import com.matchme.server.repository.NotificationRepository;
import com.matchme.server.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    public void createConnectionRequestNotification(Long receiverId, Long requesterId, Long connectionId) {
        Optional<User> requesterOpt = userRepository.findById(requesterId);
        if (requesterOpt.isPresent()) {
            User requester = requesterOpt.get();
            String message = requester.getFirstName() + " " + requester.getLastName() +
                    " " + Notification.NotificationType.CONNECTION_REQUEST.getMessageTemplate();

            Notification notification = new Notification();
            notification.setUser(userRepository.findById(receiverId).orElse(null));
            notification.setType(Notification.NotificationType.CONNECTION_REQUEST.name());
            notification.setTitle(Notification.NotificationType.CONNECTION_REQUEST.getTitle());
            notification.setMessage(message);
            notification.setRelatedUserId(requesterId);
            notification.setRelatedConnectionId(connectionId);

            notificationRepository.save(notification);

            // Send real-time notification via WebSocket
            sendRealtimeNotification(receiverId, notification);
        }
    }

    public void createConnectionAcceptedNotification(Long requesterId, Long accepterId, Long connectionId) {
        Optional<User> accepterOpt = userRepository.findById(accepterId);
        if (accepterOpt.isPresent()) {
            User accepter = accepterOpt.get();
            String message = accepter.getFirstName() + " " + accepter.getLastName() +
                    " " + Notification.NotificationType.CONNECTION_ACCEPTED.getMessageTemplate();

            Notification notification = new Notification();
            notification.setUser(userRepository.findById(requesterId).orElse(null));
            notification.setType(Notification.NotificationType.CONNECTION_ACCEPTED.name());
            notification.setTitle(Notification.NotificationType.CONNECTION_ACCEPTED.getTitle());
            notification.setMessage(message);
            notification.setRelatedUserId(accepterId);
            notification.setRelatedConnectionId(connectionId);

            notificationRepository.save(notification);

            // Send real-time notification via WebSocket
            sendRealtimeNotification(requesterId, notification);
        }
    }

    public void createConnectionDismissedNotification(Long requesterId, Long dismisserId, Long connectionId) {
        Optional<User> dismisserOpt = userRepository.findById(dismisserId);
        if (dismisserOpt.isPresent()) {
            User dismisser = dismisserOpt.get();
            String message = dismisser.getFirstName() + " " + dismisser.getLastName() +
                    " " + Notification.NotificationType.CONNECTION_DISMISSED.getMessageTemplate();

            Notification notification = new Notification();
            notification.setUser(userRepository.findById(requesterId).orElse(null));
            notification.setType(Notification.NotificationType.CONNECTION_DISMISSED.name());
            notification.setTitle(Notification.NotificationType.CONNECTION_DISMISSED.getTitle());
            notification.setMessage(message);
            notification.setRelatedUserId(dismisserId);
            notification.setRelatedConnectionId(connectionId);

            notificationRepository.save(notification);

            // Send real-time notification via WebSocket
            sendRealtimeNotification(requesterId, notification);
        }
    }

    public void createMessageNotification(Long userId, Long senderId, Long chatId, String messageContent) {
        User sender = userRepository.findById(senderId).orElseThrow(() -> new RuntimeException("Sender not found"));

        Notification notification = new Notification();
        notification.setUser(userRepository.findById(userId).orElseThrow(() -> new RuntimeException("User not found")));
        notification.setType("MESSAGE");
        notification.setTitle("New Message");
        notification
                .setMessage(messageContent.length() > 50 ? messageContent.substring(0, 50) + "..." : messageContent);
        notification.setRead(false);
        notification.setRelatedUserId(senderId);
        notification.setRelatedConnectionId(chatId); // Using this field to store chatId
        notification.setCreatedAt(java.time.LocalDateTime.now());

        notificationRepository.save(notification);

        // Send real-time notification
        sendRealtimeNotification(userId, notification);
    }

    public List<Notification> getUserNotifications(Long userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public List<Notification> getUnreadNotifications(Long userId) {
        return notificationRepository.findUnreadByUserIdOrderByCreatedAtDesc(userId);
    }

    public long getUnreadNotificationCount(Long userId) {
        return notificationRepository.countUnreadByUserId(userId);
    }

    public void markNotificationAsRead(Long notificationId, Long userId) {
        Optional<Notification> notificationOpt = notificationRepository.findById(notificationId);
        if (notificationOpt.isPresent()) {
            Notification notification = notificationOpt.get();
            if (notification.getUser().getId().equals(userId)) {
                notification.setRead(true);
                notificationRepository.save(notification);
            }
        }
    }

    public void markAllNotificationsAsRead(Long userId) {
        List<Notification> unreadNotifications = notificationRepository.findUnreadByUserIdOrderByCreatedAtDesc(userId);
        for (Notification notification : unreadNotifications) {
            notification.setRead(true);
        }
        notificationRepository.saveAll(unreadNotifications);
    }

    public void deleteReadNotifications(Long userId) {
        notificationRepository.deleteByUserIdAndIsReadTrue(userId);
    }

    private void sendRealtimeNotification(Long userId, Notification notification) {
        try {
            messagingTemplate.convertAndSendToUser(
                    userId.toString(),
                    "/queue/notifications",
                    notification);
        } catch (Exception e) {
            System.err.println("Failed to send real-time notification: " + e.getMessage());
        }
    }
}
