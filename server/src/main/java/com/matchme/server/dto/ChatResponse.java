package com.matchme.server.dto;

import com.matchme.server.entity.Chat;
import com.matchme.server.entity.User;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ChatResponse {
    private Long id;
    private Long otherUserId;
    private String otherUserName;
    private String otherUserProfilePictureUrl;
    private boolean otherUserIsOnline;
    private String lastMessage;
    private LocalDateTime lastMessageAt;
    private int unreadCount;
    private List<MessageResponse> messages;

    public static ChatResponse fromChat(Chat chat, Long currentUserId, List<MessageResponse> messages,
            int unreadCount) {
        ChatResponse response = new ChatResponse();
        response.setId(chat.getId());

        // Determine the other user
        User otherUser;
        if (chat.getUser1().getId().equals(currentUserId)) {
            otherUser = chat.getUser2();
            response.setOtherUserId(chat.getUser2().getId());
            response.setOtherUserName(chat.getUser2().getFirstName() + " " + chat.getUser2().getLastName());
            response.setOtherUserProfilePictureUrl(chat.getUser2().getProfilePictureUrl());
        } else {
            otherUser = chat.getUser1();
            response.setOtherUserId(chat.getUser1().getId());
            response.setOtherUserName(chat.getUser1().getFirstName() + " " + chat.getUser1().getLastName());
            response.setOtherUserProfilePictureUrl(chat.getUser1().getProfilePictureUrl());
        }

        // Set online status based on recent activity
        response.setOtherUserIsOnline(isUserCurrentlyActive(otherUser));

        response.setLastMessageAt(chat.getLastMessageAt());
        response.setMessages(messages);
        response.setUnreadCount(unreadCount);

        // Set last message content if available
        if (!messages.isEmpty()) {
            response.setLastMessage(messages.get(0).getContent());
        }

        return response;
    }

    private static boolean isUserCurrentlyActive(User user) {
        if (!user.isOnline()) {
            return false;
        }

        // Consider user online only if they were active within the last 5 minutes
        if (user.getLastActive() == null) {
            return false;
        }

        LocalDateTime fiveMinutesAgo = LocalDateTime.now().minusMinutes(5);
        return user.getLastActive().isAfter(fiveMinutesAgo);
    }
}
