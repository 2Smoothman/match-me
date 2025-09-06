package com.matchme.server.controller;

import com.matchme.server.dto.MessageRequest;
import com.matchme.server.dto.MessageResponse;
import com.matchme.server.entity.User;
import com.matchme.server.repository.UserRepository;
import com.matchme.server.service.ChatService;
import com.matchme.server.service.NotificationService;
import com.matchme.server.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Controller;
import java.security.Principal;
import java.util.HashMap;
import java.util.Map;

@Controller
public class WebSocketController {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private ChatService chatService;

    @Autowired
    private UserService userService;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private UserRepository userRepository;

    @MessageMapping("/chat.sendMessage")
    public void sendMessage(@Payload MessageRequest messageRequest, StompHeaderAccessor headerAccessor) {
        try {
            // Get the authenticated user from the WebSocket session
            Principal principal = headerAccessor.getUser();

            if (principal == null) {
                messagingTemplate.convertAndSend("/topic/errors", "Authentication required");
                return;
            }

            // Get user details from principal
            String email = principal.getName();

            // Get the user from repository
            User currentUser = userRepository.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            // Send the message and get the response
            MessageResponse messageResponse = chatService.sendMessage(messageRequest, currentUser);

            // Send the message to the chat topic for all participants
            String topic = "/topic/chat/" + messageRequest.getChatId();
            messagingTemplate.convertAndSend(topic, messageResponse);

            // Create notification for the recipient (if not the sender)
            try {
                // For now, we'll skip the notification creation as we need to refactor
                // the chat service to properly identify the other user in the chat
                // This can be implemented later when we have a proper chat entity structure
            } catch (Exception e) {
                // Log but don't fail the message sending
                System.err.println("Failed to create message notification: " + e.getMessage());
            }

        } catch (Exception e) {
            // Send error message back to sender
            try {
                Principal principal = headerAccessor.getUser();
                if (principal != null) {
                    String email = principal.getName();
                    User currentUser = userRepository.findByEmail(email)
                            .orElseThrow(() -> new RuntimeException("User not found"));
                    messagingTemplate.convertAndSendToUser(
                            currentUser.getId().toString(),
                            "/queue/errors",
                            "Failed to send message: " + e.getMessage());
                } else {
                    messagingTemplate.convertAndSend("/topic/errors", "Failed to send message: " + e.getMessage());
                }
            } catch (Exception ex) {
                messagingTemplate.convertAndSend("/topic/errors", "Failed to send message: " + e.getMessage());
            }
        }
    }

    @MessageMapping("/chat.addUser")
    public void addUser(@Payload String username) {
        // This can be used to track online users if needed
        // For now, we'll just acknowledge the connection
        User currentUser = userService.getCurrentUser();
        messagingTemplate.convertAndSendToUser(
                currentUser.getId().toString(),
                "/queue/status",
                "Connected to chat");
    }

    @MessageMapping("/chat.typing")
    public void handleTyping(@Payload Map<String, Object> payload, StompHeaderAccessor headerAccessor) {
        try {
            // Get the authenticated user from the WebSocket session
            Principal principal = headerAccessor.getUser();
            if (principal == null) {
                System.err.println("No authenticated user found for typing indicator");
                return;
            }

            String email = principal.getName();
            User currentUser = userRepository.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Long chatId = Long.valueOf(payload.get("chatId").toString());
            Boolean isTyping = Boolean.valueOf(payload.get("isTyping").toString());

            System.out.println("Typing indicator from user " + currentUser.getFirstName() + " for chat " + chatId + ": "
                    + isTyping);

            // Send typing status to all participants in the chat
            String topic = "/topic/chat/" + chatId + "/typing";
            Map<String, Object> typingMessage = new HashMap<>();
            typingMessage.put("userId", currentUser.getId());
            typingMessage.put("userName", currentUser.getFirstName() + " " + currentUser.getLastName());
            typingMessage.put("isTyping", isTyping);

            messagingTemplate.convertAndSend(topic, typingMessage);
            System.out.println("Sent typing indicator to topic: " + topic);

        } catch (Exception e) {
            System.err.println("Error handling typing indicator: " + e.getMessage());
            e.printStackTrace();
        }
    }
}
