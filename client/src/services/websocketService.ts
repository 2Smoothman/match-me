import SockJS from "sockjs-client";
import * as Stomp from "stompjs";

interface Message {
  id: number;
  chatId: number;
  senderId: number;
  senderName: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

interface MessageRequest {
  chatId: number;
  content: string;
}

class WebSocketService {
  private stompClient: Stomp.Client | null = null;
  private isConnected = false;

  connect(token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const socket = new SockJS("http://localhost:8080/ws");
      this.stompClient = Stomp.over(socket);

      if (this.stompClient) {
        // Enable debug logging (can be removed in production)
        // this.stompClient.debug = (str) => {
        //   console.log("STOMP Debug:", str);
        // };

        this.stompClient.connect(
          {
            Authorization: `Bearer ${token}`,
          },
          () => {
            this.isConnected = true;
            console.log("Connected to WebSocket successfully");
            resolve();
          },
          (error) => {
            console.error("WebSocket connection error:", error);
            reject(error);
          }
        );
      } else {
        reject(new Error("Failed to create STOMP client"));
      }
    });
  }

  disconnect() {
    if (this.stompClient && this.isConnected) {
      this.stompClient.disconnect(() => {
        console.log("Disconnected from WebSocket");
        this.isConnected = false;
      });
    }
  }

  sendMessage(messageRequest: MessageRequest) {
    if (this.stompClient && this.isConnected) {
      this.stompClient.send("/app/chat.sendMessage", {}, JSON.stringify(messageRequest));
    } else {
      console.error("WebSocket not connected");
    }
  }

  subscribeToChat(chatId: number, callback: (message: Message) => void) {
    if (this.stompClient && this.isConnected) {
      this.stompClient.subscribe(`/topic/chat/${chatId}`, (message) => {
        const messageData: Message = JSON.parse(message.body);
        callback(messageData);
      });
    }
  }

  unsubscribeFromChat(chatId: number) {
    if (this.stompClient && this.isConnected) {
      this.stompClient.unsubscribe(`/topic/chat/${chatId}`);
    }
  }

  subscribeToUserMessages(callback: (message: Message) => void) {
    if (this.stompClient && this.isConnected) {
      this.stompClient.subscribe("/user/queue/messages", (message) => {
        const messageData: Message = JSON.parse(message.body);
        callback(messageData);
      });
    }
  }

  subscribeToErrors(callback: (error: string) => void) {
    if (this.stompClient && this.isConnected) {
      this.stompClient.subscribe("/user/queue/errors", (message) => {
        const error: string = message.body;
        callback(error);
      });
    }
  }

  subscribeToStatus(callback: (status: string) => void) {
    if (this.stompClient && this.isConnected) {
      this.stompClient.subscribe("/user/queue/status", (message) => {
        const status: string = message.body;
        callback(status);
      });
    }
  }

  subscribeToNotifications(callback: (notification: any) => void) {
    if (this.stompClient && this.isConnected) {
      this.stompClient.subscribe("/user/queue/notifications", (message) => {
        const notification = JSON.parse(message.body);
        callback(notification);
      });
    }
  }

  subscribeToTyping(chatId: number, callback: (typingData: any) => void) {
    console.log('DEBUG: WebSocket subscribeToTyping called:', { chatId, connected: this.isConnected });
    if (this.stompClient && this.isConnected) {
      console.log('DEBUG: Subscribing to typing topic:', `/topic/chat/${chatId}/typing`);
      this.stompClient.subscribe(`/topic/chat/${chatId}/typing`, (message) => {
        console.log('DEBUG: Received typing message via WebSocket:', message.body);
        const typingData = JSON.parse(message.body);
        callback(typingData);
      });
    } else {
      console.log('DEBUG: Cannot subscribe to typing - WebSocket not connected');
    }
  }

  unsubscribeFromTyping(chatId: number) {
    if (this.stompClient && this.isConnected) {
      this.stompClient.unsubscribe(`/topic/chat/${chatId}/typing`);
    }
  }

  sendTypingStatus(chatId: number, isTyping: boolean) {
    console.log('DEBUG: WebSocket sendTypingStatus called:', { chatId, isTyping, connected: this.isConnected });
    if (this.stompClient && this.isConnected) {
      console.log('DEBUG: Sending typing status via WebSocket');
      this.stompClient.send("/app/chat.typing", {}, JSON.stringify({
        chatId: chatId,
        isTyping: isTyping
      }));
    } else {
      console.log('DEBUG: Cannot send typing status - WebSocket not connected');
    }
  }

  isWebSocketConnected(): boolean {
    return this.isConnected;
  }
}

export const webSocketService = new WebSocketService();
export type { Message, MessageRequest };
