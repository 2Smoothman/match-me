package com.matchme.server.controller;

import com.matchme.server.dto.MessageRequest;
import com.matchme.server.dto.MessageResponse;
import com.matchme.server.entity.User;
import com.matchme.server.repository.UserRepository;
import com.matchme.server.service.ChatService;
import com.matchme.server.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Controller;
import java.security.Principal;

@Controller
public class WebSocketController {
    
    @Autowired
    private SimpMessagingTemplate messagingTemplate;
    
    @Autowired
    private ChatService chatService;
    
    @Autowired
    private UserService userService;
    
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
                        "Failed to send message: " + e.getMessage()
                    );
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
            "Connected to chat"
        );
    }
}
