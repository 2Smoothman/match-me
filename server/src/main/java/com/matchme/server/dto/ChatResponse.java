package com.matchme.server.dto;

import com.matchme.server.entity.Chat;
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
        if (chat.getUser1().getId().equals(currentUserId)) {
            response.setOtherUserId(chat.getUser2().getId());
            response.setOtherUserName(chat.getUser2().getFirstName() + " " + chat.getUser2().getLastName());
            response.setOtherUserProfilePictureUrl(chat.getUser2().getProfilePictureUrl());
            response.setOtherUserIsOnline(chat.getUser2().isOnline());
        } else {
            response.setOtherUserId(chat.getUser1().getId());
            response.setOtherUserName(chat.getUser1().getFirstName() + " " + chat.getUser1().getLastName());
            response.setOtherUserProfilePictureUrl(chat.getUser1().getProfilePictureUrl());
            response.setOtherUserIsOnline(chat.getUser1().isOnline());
        }

        response.setLastMessageAt(chat.getLastMessageAt());
        response.setMessages(messages);
        response.setUnreadCount(unreadCount);

        // Set last message content if available
        if (!messages.isEmpty()) {
            response.setLastMessage(messages.get(0).getContent());
        }

        return response;
    }
}
