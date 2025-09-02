package com.matchme.server.controller;

import com.matchme.server.dto.ChatResponse;
import com.matchme.server.dto.MessageRequest;
import com.matchme.server.dto.MessageResponse;
import com.matchme.server.service.ChatService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class ChatController {
    
    @Autowired
    private ChatService chatService;
    
    @GetMapping("/chats")
    public ResponseEntity<List<ChatResponse>> getUserChats() {
        try {
            List<ChatResponse> chats = chatService.getUserChats();
            return ResponseEntity.ok(chats);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @GetMapping("/chats/{userId}")
    public ResponseEntity<ChatResponse> getChatWithUser(@PathVariable Long userId) {
        try {
            ChatResponse chat = chatService.getChatWithUser(userId);
            return ResponseEntity.ok(chat);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @PostMapping("/chats/messages")
    public ResponseEntity<MessageResponse> sendMessage(@RequestBody MessageRequest messageRequest) {
        try {
            MessageResponse message = chatService.sendMessage(messageRequest);
            return ResponseEntity.ok(message);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @PostMapping("/chats/{chatId}/read")
    public ResponseEntity<Void> markMessagesAsRead(@PathVariable Long chatId) {
        try {
            chatService.markMessagesAsRead(chatId);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
}
