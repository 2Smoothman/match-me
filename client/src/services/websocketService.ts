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
        this.stompClient.connect(
          {
            Authorization: `Bearer ${token}`,
          },
          () => {
            this.isConnected = true;
            resolve();
          },
          (error) => {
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
        this.isConnected = false;
      });
    }
  }

  sendMessage(messageRequest: MessageRequest) {
    if (this.stompClient && this.isConnected) {
      this.stompClient.send("/app/chat.sendMessage", {}, JSON.stringify(messageRequest));
    } else {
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
    if (this.stompClient && this.isConnected) {
      this.stompClient.subscribe(`/topic/chat/${chatId}/typing`, (message) => {
        const typingData = JSON.parse(message.body);
        callback(typingData);
      });
    }
  }

  unsubscribeFromTyping(chatId: number) {
    if (this.stompClient && this.isConnected) {
      this.stompClient.unsubscribe(`/topic/chat/${chatId}/typing`);
    }
  }

  sendTypingStatus(chatId: number, isTyping: boolean) {
    if (this.stompClient && this.isConnected) {
      this.stompClient.send(
        "/app/chat.typing",
        {},
        JSON.stringify({
          chatId: chatId,
          isTyping: isTyping,
        })
      );
    }
  }

  isWebSocketConnected(): boolean {
    return this.isConnected;
  }
}

export const webSocketService = new WebSocketService();
export type { Message, MessageRequest };
