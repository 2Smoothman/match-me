import React, { useState, useEffect, useRef } from "react";
import Navigation from "./Navigation";
import { chatService, ChatResponse, Message } from "../services/chatService";
import { webSocketService } from "../services/websocketService";
import { useAuth } from "../contexts/AuthContext";
import axios from "axios";
import "./Chat.css";

interface ConnectedUser {
  id: number;
  firstName: string;
  lastName: string;
  profilePictureUrl?: string;
  isOnline: boolean;
}

const Chat: React.FC = () => {
  const { user } = useAuth();
  const [chats, setChats] = useState<ChatResponse[]>([]);
  const [connectedUsers, setConnectedUsers] = useState<ConnectedUser[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatResponse | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showConnectedUsers, setShowConnectedUsers] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Set<number>>(new Set());
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);

  // Helper function to format message date/time
  const formatMessageTime = (dateString: string) => {
    const messageDate = new Date(dateString);
    const today = new Date();
    const isToday = messageDate.toDateString() === today.toDateString();

    if (isToday) {
      // Today: show only time (e.g., "2:30 PM")
      return messageDate.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } else {
      // Older: show date and time (e.g., "Dec 15, 2:30 PM")
      return messageDate.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    }
  };
  const [loadingMoreMessages, setLoadingMoreMessages] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadChats();
    loadConnectedUsers();
    connectWebSocket();

    return () => {
      if (selectedChat) {
        webSocketService.unsubscribeFromChat(selectedChat.id);
        webSocketService.unsubscribeFromTyping(selectedChat.id);
      }
      // Clear typing timeout
      if (typingTimeout) {
        clearTimeout(typingTimeout);
      }
      webSocketService.disconnect();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    scrollToBottom();
  }, [selectedChat?.messages]);

  const connectWebSocket = async () => {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        await webSocketService.connect(token);

        // Subscribe to user messages for real-time updates (only for notifications)
        webSocketService.subscribeToUserMessages((message: Message) => {
          console.log("Received message via user queue:", message);

          // Only update if this is a message from another user (not our own)
          if (message.senderId !== user?.id) {
            // Update chats list
            setChats((prevChats) => {
              return prevChats.map((chat) => {
                if (chat.id === message.chatId) {
                  // Check if message already exists (to avoid duplicates)
                  const messageExists = chat.messages.some(m => m.id === message.id);
                  if (messageExists) {
                    return chat;
                  }

                  const updatedMessages = [...chat.messages, message]; // Add to end for chronological order
                  return {
                    ...chat,
                    messages: updatedMessages,
                    lastMessage: message.content,
                    lastMessageAt: message.createdAt,
                    // Only increment unread count for messages from other users
                    unreadCount: message.senderId !== user?.id ? chat.unreadCount + 1 : chat.unreadCount,
                  };
                }
                return chat;
              });
            });

            // Update selected chat if it's the current one
            if (selectedChat && selectedChat.id === message.chatId) {
              setSelectedChat((prev) => {
                if (prev) {
                  // Check if message already exists (to avoid duplicates)
                  const messageExists = prev.messages.some(m => m.id === message.id);
                  if (messageExists) {
                    return prev;
                  }

                  return {
                    ...prev,
                    messages: [message, ...prev.messages], // Add to beginning since backend uses desc order
                  };
                }
                return prev;
              });
            }
          }
        });

        webSocketService.subscribeToErrors((error: string) => {
          setError(error);
        });
      }
    } catch (error) {
      console.error("Failed to connect to WebSocket:", error);
    }
  };

  const loadChats = async () => {
    try {
      setLoading(true);
      const chatList = await chatService.getUserChats();
      setChats(chatList);
    } catch (error) {
      setError("Failed to load chats");
      console.error("Error loading chats:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadConnectedUsers = async () => {
    try {
      const response = await axios.get('/chats/connected-users');
      setConnectedUsers(response.data);
    } catch (error) {
      console.error("Error loading connected users:", error);
    }
  };

  const startChatWithUser = async (userId: number) => {
    try {
      const chat = await chatService.getChatWithUser(userId);
      setSelectedChat(chat);
      setShowConnectedUsers(false);
      setCurrentPage(0);
      setHasMoreMessages(true);

      // Add to chats list if not already there
      setChats(prevChats => {
        const exists = prevChats.some(chat => chat.id === chat.id);
        if (!exists) {
          return [chat, ...prevChats];
        }
        return prevChats;
      });
    } catch (error) {
      setError("Failed to start chat");
      console.error("Error starting chat:", error);
    }
  };

  const selectChat = async (chat: ChatResponse) => {
    // Unsubscribe from previous chat if any
    if (selectedChat) {
      webSocketService.unsubscribeFromChat(selectedChat.id);
      webSocketService.unsubscribeFromTyping(selectedChat.id);
    }

    setSelectedChat(chat);
    setError(null);
    setCurrentPage(0);
    setHasMoreMessages(true);

    // Subscribe to the new chat for real-time messages
    webSocketService.subscribeToChat(chat.id, (message: Message) => {
      console.log("Received message via chat topic:", message);

      // If this is our own message, replace the optimistic message
      if (message.senderId === user?.id) {
        setSelectedChat((prev) => {
          if (prev && prev.id === message.chatId) {
            // Replace optimistic message with real one
            const updatedMessages = prev.messages.map(m =>
              m.id < 0 && m.senderId === user?.id && m.content === message.content
                ? message
                : m
            );

            return {
              ...prev,
              messages: updatedMessages,
            };
          }
          return prev;
        });
      } else {
        // Only add message if it's from another user (not our own)
        setSelectedChat((prev) => {
          if (prev && prev.id === message.chatId) {
            // Check if message already exists (to avoid duplicates)
            const messageExists = prev.messages.some(m => m.id === message.id);
            if (messageExists) {
              return prev;
            }

            return {
              ...prev,
              messages: [message, ...prev.messages], // Add to beginning since backend uses desc order
            };
          }
          return prev;
        });

        // Also update the chats list
        setChats((prevChats) => {
          return prevChats.map((c) => {
            if (c.id === message.chatId) {
              const messageExists = c.messages.some(m => m.id === message.id);
              if (messageExists) {
                return c;
              }

              return {
                ...c,
                messages: [message, ...c.messages], // Add to beginning since backend uses desc order
                lastMessage: message.content,
                lastMessageAt: message.createdAt,
                // Only increment unread count for messages from other users
                unreadCount: message.senderId !== user?.id ? c.unreadCount + 1 : c.unreadCount,
              };
            }
            return c;
          });
        });
      }
    });

    // Subscribe to typing indicators for this chat
    console.log('DEBUG: Subscribing to typing indicators for chat:', chat.id);
    webSocketService.subscribeToTyping(chat.id, (typingData: any) => {
      console.log('DEBUG: Received typing data:', typingData, 'current user ID:', user?.id);
      if (typingData.userId !== user?.id) {
        console.log('DEBUG: Processing typing indicator from user:', typingData.userId, 'isTyping:', typingData.isTyping);
        setTypingUsers((prev) => {
          const newSet = new Set(prev);
          if (typingData.isTyping) {
            newSet.add(typingData.userId);
            console.log('DEBUG: Added user to typing users. New size:', newSet.size);
          } else {
            newSet.delete(typingData.userId);
            console.log('DEBUG: Removed user from typing users. New size:', newSet.size);
          }
          return newSet;
        });
      } else {
        console.log('DEBUG: Ignoring typing indicator from self');
      }
    });

    // Clear any existing typing users when switching chats
    setTypingUsers(new Set());

    // Mark messages as read
    try {
      await chatService.markMessagesAsRead(chat.id);
      // Update local state to reflect read messages
      setChats((prevChats) => prevChats.map((c) => (c.id === chat.id ? { ...c, unreadCount: 0 } : c)));
    } catch (error) {
      console.error("Error marking messages as read:", error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedChat) return;

    const messageRequest = {
      chatId: selectedChat.id,
      content: newMessage.trim(),
    };

    // Store message content before clearing input
    const messageContent = newMessage.trim();

    try {
      // Clear the input immediately for better UX
      setNewMessage("");

      // Stop typing indicator
      if (isTyping) {
        webSocketService.sendTypingStatus(selectedChat.id, false);
        setIsTyping(false);
      }

      // Send via WebSocket for real-time delivery
      webSocketService.sendMessage(messageRequest);

      // Optimistically add the message to the UI immediately
      const optimisticMessage: Message = {
        id: -Date.now(), // Negative ID to distinguish from real messages
        chatId: selectedChat.id,
        senderId: user?.id || 0,
        senderName: `${user?.firstName} ${user?.lastName}`,
        content: messageContent,
        isRead: false,
        createdAt: new Date().toISOString(),
      };

      // Update selected chat immediately (add to end for chronological order)
      setSelectedChat(prev => {
        if (prev) {
          return {
            ...prev,
            messages: [optimisticMessage, ...prev.messages], // Add to beginning since backend uses desc order
            lastMessage: messageContent,
            lastMessageAt: optimisticMessage.createdAt,
          };
        }
        return prev;
      });

      // Update chats list
      setChats(prevChats =>
        prevChats.map(chat =>
          chat.id === selectedChat.id
            ? { ...chat, lastMessage: messageContent, lastMessageAt: optimisticMessage.createdAt }
            : chat
        )
      );

    } catch (error) {
      setError("Failed to send message");
      console.error("Error sending message:", error);
      // Restore the message if sending failed
      setNewMessage(messageContent);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleTyping = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewMessage(e.target.value);

    if (!selectedChat) {
      console.log('DEBUG: No selected chat for typing indicator');
      return;
    }

    // Send typing indicator
    if (!isTyping) {
      console.log('DEBUG: Sending typing START for chat:', selectedChat.id);
      webSocketService.sendTypingStatus(selectedChat.id, true);
      setIsTyping(true);
    }

    // Clear existing timeout
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }

    // Set new timeout to stop typing indicator
    const timeout = setTimeout(() => {
      console.log('DEBUG: Sending typing STOP for chat:', selectedChat.id);
      webSocketService.sendTypingStatus(selectedChat.id, false);
      setIsTyping(false);
    }, 1000);

    setTypingTimeout(timeout);
  };

  const loadMoreMessages = async () => {
    if (!selectedChat || loadingMoreMessages || !hasMoreMessages) return;

    setLoadingMoreMessages(true);
    try {
      const nextPage = currentPage + 1;
      const messageData = await chatService.getChatMessages(selectedChat.id, nextPage, 20);

      if (messageData.content.length > 0) {
        // Add older messages to the end (since we display reversed, older messages go at end)
        setSelectedChat(prev => {
          if (prev) {
            const allMessages = [...prev.messages, ...messageData.content];
            // Remove duplicates by ID
            const uniqueMessages = allMessages.filter((message, index, array) =>
              array.findIndex(m => m.id === message.id) === index
            );

            return {
              ...prev,
              messages: uniqueMessages
            };
          }
          return prev;
        });
        setCurrentPage(nextPage);
      }

      // Check if we've reached the last page
      setHasMoreMessages(!messageData.last);
    } catch (error) {
      console.error("Error loading more messages:", error);
      setError("Failed to load more messages");
    } finally {
      setLoadingMoreMessages(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  if (loading) {
    return (
      <div className="chat-page">
        <Navigation />
        <div className="page-content">
          <div className="loading">Loading chats...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-page">
      <Navigation />
      <div className="page-content">
        <div className="chat-container">
          <div className="chat-sidebar">
            <div className="chat-header">
              <h2>Chats</h2>
              <button
                className="new-chat-btn"
                onClick={() => setShowConnectedUsers(!showConnectedUsers)}
              >
                {showConnectedUsers ? "Hide" : "New Chat"}
              </button>
            </div>

            {showConnectedUsers && (
              <div className="connected-users-section">
                <h3>Start a new chat</h3>
                {connectedUsers.length === 0 ? (
                  <p className="no-connections">No connections yet. Connect with someone first!</p>
                ) : (
                  <div className="connected-users-list">
                    {connectedUsers.map((connectedUser) => (
                      <div
                        key={connectedUser.id}
                        className="connected-user-item"
                        onClick={() => startChatWithUser(connectedUser.id)}
                      >
                        <div className="user-avatar">
                          {connectedUser.profilePictureUrl && connectedUser.profilePictureUrl !== "👤" ? (
                            <img src={`http://localhost:8080${connectedUser.profilePictureUrl}`} alt={`${connectedUser.firstName}'s profile`} />
                          ) : (
                            <div className="default-avatar">👤</div>
                          )}
                          <span className={`online-indicator ${connectedUser.isOnline ? 'online' : 'offline'}`}></span>
                        </div>
                        <div className="user-info">
                          <h4>{connectedUser.firstName} {connectedUser.lastName}</h4>
                          <span className="start-chat-text">Start chat</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="existing-chats-section">
              <h3>Your conversations</h3>
              {chats.length === 0 ? (
                <p className="no-chats">No chats yet. Start a conversation with someone!</p>
              ) : (
                <div className="chat-list">
                  {chats.map((chat) => (
                    <div
                      key={chat.id}
                      className={`chat-item ${selectedChat?.id === chat.id ? "active" : ""}`}
                      onClick={() => selectChat(chat)}
                    >
                      <div className="chat-avatar">
                        {chat.otherUserProfilePictureUrl && chat.otherUserProfilePictureUrl !== "👤" ? (
                          <img src={`http://localhost:8080${chat.otherUserProfilePictureUrl}`} alt={`${chat.otherUserName}'s profile`} />
                        ) : (
                          <div className="default-avatar">👤</div>
                        )}
                        <span className={`online-indicator ${chat.otherUserIsOnline ? 'online' : 'offline'}`}></span>
                      </div>
                      <div className="chat-info">
                        <h4>{chat.otherUserName}</h4>
                        <p className="last-message">{chat.lastMessage || "No messages yet"}</p>
                      </div>
                      {chat.unreadCount > 0 && <span className="unread-badge">{chat.unreadCount}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="chat-main">
            {selectedChat ? (
              <>
                <div className="chat-header">
                  <div className="chat-header-content">
                    <div className="chat-user-info">
                      <div className="chat-user-avatar">
                        {selectedChat.otherUserProfilePictureUrl && selectedChat.otherUserProfilePictureUrl !== "👤" ? (
                          <img src={`http://localhost:8080${selectedChat.otherUserProfilePictureUrl}`} alt={`${selectedChat.otherUserName}'s profile`} />
                        ) : (
                          <div className="default-avatar">👤</div>
                        )}
                        <span className={`online-indicator-chat ${selectedChat.otherUserIsOnline ? 'online' : 'offline'}`}></span>
                      </div>
                      <div className="chat-user-details">
                        <h2>{selectedChat.otherUserName}</h2>
                        <span className="user-status">{selectedChat.otherUserIsOnline ? 'Online' : 'Offline'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="messages-container">
                  {selectedChat.messages.length === 0 ? (
                    <div className="no-messages">
                      <div className="no-messages-icon">💬</div>
                      <p>No messages yet. Start the conversation!</p>
                    </div>
                  ) : (
                    <>
                      {hasMoreMessages && (
                        <div className="load-more-container">
                          <button
                            className="load-more-btn"
                            onClick={loadMoreMessages}
                            disabled={loadingMoreMessages}
                          >
                            {loadingMoreMessages ? "Loading..." : "Load More Messages"}
                          </button>
                        </div>
                      )}
                      {selectedChat.messages
                        .slice()
                        .reverse()
                        .map((message) => (
                          <div key={message.id} className={`message ${message.senderId === user?.id ? "sent" : "received"}`}>
                            <div className="message-content">
                              {message.senderId !== user?.id && (
                                <div className="message-avatar">
                                  {message.senderProfilePictureUrl && message.senderProfilePictureUrl !== "👤" ? (
                                    <img src={`http://localhost:8080${message.senderProfilePictureUrl}`} alt={`${message.senderName}'s profile`} />
                                  ) : (
                                    <div className="default-avatar">👤</div>
                                  )}
                                </div>
                              )}
                              <div className="message-bubble">
                                <p>{message.content}</p>
                              </div>
                              <div className="message-meta">
                                <span className="message-time">{formatMessageTime(message.createdAt)}</span>
                                {message.senderId === user?.id && (
                                  <span className={`message-status ${message.isRead ? 'read' : 'sent'}`}>
                                    {message.isRead ? '✓✓' : '✓'}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                    </>
                  )}
                  <div ref={messagesEndRef} />

                  {/* Typing indicators */}
                  {typingUsers.size > 0 && (
                    <div className="typing-indicator">
                      <div className="typing-dots">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                      <span className="typing-text">
                        {Array.from(typingUsers).map((userId) => {
                          // Find the user name from connected users or chats
                          const user = connectedUsers.find(u => u.id === userId) ||
                            chats.find(c => c.otherUser.id === userId)?.otherUser;
                          return user ? `${user.firstName} ${user.lastName}` : 'Someone';
                        }).join(', ')} {typingUsers.size === 1 ? 'is' : 'are'} typing...
                      </span>
                    </div>
                  )}
                </div>

                <div className="message-input">
                  <div className="input-container">
                    <textarea
                      value={newMessage}
                      onChange={handleTyping}
                      onKeyPress={handleKeyPress}
                      placeholder="Type your message..."
                      rows={1}
                      className="message-textarea"
                    />
                    <button
                      onClick={sendMessage}
                      disabled={!newMessage.trim()}
                      className="send-button"
                    >
                      <span className="send-icon">➤</span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="no-chat-selected">
                <h2>Select a chat to start messaging</h2>
                <p>Choose a conversation from the sidebar to begin chatting.</p>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="error-message">
            {error}
            <button onClick={() => setError(null)}>×</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
