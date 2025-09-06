package com.matchme.server.service;

import com.matchme.server.dto.ChatResponse;
import com.matchme.server.dto.MessageRequest;
import com.matchme.server.dto.MessageResponse;
import com.matchme.server.entity.Chat;
import com.matchme.server.entity.Connection;
import com.matchme.server.entity.Message;
import com.matchme.server.entity.User;
import com.matchme.server.repository.ChatRepository;
import com.matchme.server.repository.ConnectionRepository;
import com.matchme.server.repository.MessageRepository;
import com.matchme.server.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@Transactional
public class ChatService {

    @Autowired
    private ChatRepository chatRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserService userService;

    @Autowired
    private ConnectionRepository connectionRepository;

    public List<ChatResponse> getUserChats() {
        User currentUser = userService.getCurrentUser();
        List<Chat> chats = chatRepository.findChatsByUser(currentUser.getId());

        return chats.stream()
                .map(chat -> {
                    // Get recent messages (last 20) in reverse chronological order (newest first)
                    Pageable pageable = PageRequest.of(0, 20);
                    Page<Message> messagePage = messageRepository.findByChatIdOrderByCreatedAtDesc(chat.getId(),
                            pageable);
                    List<MessageResponse> messages = messagePage.getContent().stream()
                            .map(MessageResponse::fromMessage)
                            .collect(Collectors.toList());

                    // Count unread messages
                    long unreadCount = messageRepository.countUnreadMessages(chat.getId(), currentUser.getId());

                    return ChatResponse.fromChat(chat, currentUser.getId(), messages, (int) unreadCount);
                })
                .collect(Collectors.toList());
    }

    public ChatResponse getChatWithUser(Long otherUserId) {
        User currentUser = userService.getCurrentUser();
        User otherUser = userRepository.findById(otherUserId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Find or create chat between users
        Optional<Chat> existingChat = chatRepository.findChatBetweenUsers(currentUser.getId(), otherUserId);
        Chat chat;

        if (existingChat.isPresent()) {
            chat = existingChat.get();
        } else {
            // Create new chat
            chat = new Chat();
            chat.setUser1(currentUser);
            chat.setUser2(otherUser);
            chat = chatRepository.save(chat);
        }

        // Get recent messages for this chat in reverse chronological order (newest
        // first)
        Pageable pageable = PageRequest.of(0, 50);
        Page<Message> messagePage = messageRepository.findByChatIdOrderByCreatedAtDesc(chat.getId(), pageable);
        List<MessageResponse> messages = messagePage.getContent().stream()
                .map(MessageResponse::fromMessage)
                .collect(Collectors.toList());

        // Count unread messages
        long unreadCount = messageRepository.countUnreadMessages(chat.getId(), currentUser.getId());

        return ChatResponse.fromChat(chat, currentUser.getId(), messages, (int) unreadCount);
    }

    public MessageResponse sendMessage(MessageRequest messageRequest) {
        User currentUser = userService.getCurrentUser();
        return sendMessage(messageRequest, currentUser);
    }

    public MessageResponse sendMessage(MessageRequest messageRequest, User currentUser) {
        Chat chat = chatRepository.findById(messageRequest.getChatId())
                .orElseThrow(() -> new RuntimeException("Chat not found"));

        // Verify user is part of this chat
        if (!chat.getUser1().getId().equals(currentUser.getId()) &&
                !chat.getUser2().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Unauthorized to send message to this chat");
        }

        // Create and save message
        Message message = new Message();
        message.setChat(chat);
        message.setSender(currentUser);
        message.setContent(messageRequest.getContent());
        message = messageRepository.save(message);

        // Update chat's last message time
        chat.setLastMessageAt(LocalDateTime.now());
        chatRepository.save(chat);

        return MessageResponse.fromMessage(message);
    }

    public void markMessagesAsRead(Long chatId) {
        User currentUser = userService.getCurrentUser();
        Chat chat = chatRepository.findById(chatId)
                .orElseThrow(() -> new RuntimeException("Chat not found"));

        // Verify user is part of this chat
        if (!chat.getUser1().getId().equals(currentUser.getId()) &&
                !chat.getUser2().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Unauthorized to mark messages in this chat");
        }

        // Mark all unread messages from other users as read
        List<Message> unreadMessages = messageRepository.findUnreadMessages(chatId, currentUser.getId());
        for (Message message : unreadMessages) {
            message.setRead(true);
        }
        messageRepository.saveAll(unreadMessages);
    }

    public List<User> getConnectedUsersForChat() {
        User currentUser = userService.getCurrentUser();
        List<Connection> connections = connectionRepository.findAcceptedConnections(currentUser.getId());

        return connections.stream()
                .map(connection -> {
                    // Return the other user (not the current user)
                    if (connection.getRequester().getId().equals(currentUser.getId())) {
                        return connection.getReceiver();
                    } else {
                        return connection.getRequester();
                    }
                })
                .collect(Collectors.toList());
    }

    public Page<MessageResponse> getChatMessages(Long chatId, int page, int size) {
        User currentUser = userService.getCurrentUser();

        // Verify user has access to this chat
        Optional<Chat> chatOpt = chatRepository.findById(chatId);
        if (chatOpt.isEmpty()) {
            throw new RuntimeException("Chat not found");
        }

        Chat chat = chatOpt.get();
        if (!chat.getUser1().getId().equals(currentUser.getId()) &&
                !chat.getUser2().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Unauthorized to access this chat");
        }

        Pageable pageable = PageRequest.of(page, size);
        Page<Message> messagePage = messageRepository.findByChatIdOrderByCreatedAtDesc(chatId, pageable);

        return messagePage.map(MessageResponse::fromMessage);
    }
}
