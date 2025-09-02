import React, { useState, useEffect, useRef } from "react";
import Navigation from "./Navigation";
import { chatService, ChatResponse, Message } from "../services/chatService";
import { webSocketService } from "../services/websocketService";
import { useAuth } from "../contexts/AuthContext";
import "./Chat.css";

const Chat: React.FC = () => {
  const { user } = useAuth();
  const [chats, setChats] = useState<ChatResponse[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatResponse | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadChats();
    connectWebSocket();

    return () => {
      if (selectedChat) {
        webSocketService.unsubscribeFromChat(selectedChat.id);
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

        // Subscribe to user messages for real-time updates
        webSocketService.subscribeToUserMessages((message: Message) => {
          setChats((prevChats) => {
            return prevChats.map((chat) => {
              if (chat.id === message.chatId) {
                const updatedMessages = [...chat.messages, message];
                return {
                  ...chat,
                  messages: updatedMessages,
                  lastMessage: message.content,
                  lastMessageAt: message.createdAt,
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
                return {
                  ...prev,
                  messages: [...prev.messages, message],
                };
              }
              return prev;
            });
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

  const selectChat = async (chat: ChatResponse) => {
    // Unsubscribe from previous chat if any
    if (selectedChat) {
      webSocketService.unsubscribeFromChat(selectedChat.id);
    }

    setSelectedChat(chat);
    setError(null);

    // Subscribe to the new chat for real-time messages
    webSocketService.subscribeToChat(chat.id, (message: Message) => {
      setSelectedChat((prev) => {
        if (prev && prev.id === message.chatId) {
          return {
            ...prev,
            messages: [...prev.messages, message],
          };
        }
        return prev;
      });
    });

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

    try {
      // Send via WebSocket for real-time delivery
      webSocketService.sendMessage(messageRequest);
      setNewMessage("");
    } catch (error) {
      setError("Failed to send message");
      console.error("Error sending message:", error);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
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
            <h2>Chats</h2>
            {chats.length === 0 ? (
              <p className="no-chats">No chats yet. Connect with someone to start chatting!</p>
            ) : (
              <div className="chat-list">
                {chats.map((chat) => (
                  <div
                    key={chat.id}
                    className={`chat-item ${selectedChat?.id === chat.id ? "active" : ""}`}
                    onClick={() => selectChat(chat)}
                  >
                    <div className="chat-info">
                      <h3>{chat.otherUserName}</h3>
                      <p className="last-message">{chat.lastMessage || "No messages yet"}</p>
                    </div>
                    {chat.unreadCount > 0 && <span className="unread-badge">{chat.unreadCount}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="chat-main">
            {selectedChat ? (
              <>
                <div className="chat-header">
                  <h2>{selectedChat.otherUserName}</h2>
                </div>

                <div className="messages-container">
                  {selectedChat.messages.length === 0 ? (
                    <p className="no-messages">No messages yet. Start the conversation!</p>
                  ) : (
                    selectedChat.messages.map((message) => (
                      <div key={message.id} className={`message ${message.senderId === user?.id ? "sent" : "received"}`}>
                        <div className="message-content">
                          <p>{message.content}</p>
                          <span className="message-time">{new Date(message.createdAt).toLocaleTimeString()}</span>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="message-input">
                  <textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your message..."
                    rows={1}
                  />
                  <button onClick={sendMessage} disabled={!newMessage.trim()}>
                    Send
                  </button>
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
