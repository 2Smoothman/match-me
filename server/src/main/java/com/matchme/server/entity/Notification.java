package com.matchme.server.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import com.fasterxml.jackson.annotation.JsonIgnore;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Notification {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    @JsonIgnore
    private User user;

    @Column(nullable = false)
    private String type; // "CONNECTION_REQUEST", "CONNECTION_ACCEPTED", "MESSAGE", etc.

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, length = 500)
    private String message;

    @Column(name = "is_read", nullable = false)
    private boolean isRead = false;

    @Column(name = "related_user_id")
    private Long relatedUserId; // ID of the user who triggered the notification

    @Column(name = "related_connection_id")
    private Long relatedConnectionId; // ID of the connection if applicable

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public enum NotificationType {
        CONNECTION_REQUEST("New Connection Request", "wants to connect with you!"),
        CONNECTION_ACCEPTED("Connection Accepted", "accepted your connection request!"),
        CONNECTION_DISMISSED("Connection Dismissed", "dismissed your connection request."),
        MESSAGE("New Message", "sent you a message!");

        private final String title;
        private final String messageTemplate;

        NotificationType(String title, String messageTemplate) {
            this.title = title;
            this.messageTemplate = messageTemplate;
        }

        public String getTitle() {
            return title;
        }

        public String getMessageTemplate() {
            return messageTemplate;
        }
    }
}
