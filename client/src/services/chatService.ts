import axios from "axios";

const API_BASE_URL = "http://localhost:8080";

interface Message {
  id: number;
  chatId: number;
  senderId: number;
  senderName: string;
  senderProfilePictureUrl?: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

interface MessageRequest {
  chatId: number;
  content: string;
}

interface ChatResponse {
  id: number;
  otherUserId: number;
  otherUserName: string;
  otherUserProfilePictureUrl?: string;
  otherUserIsOnline?: boolean;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  messages: Message[];
}

class ChatService {
  private getAuthHeaders() {
    const token = localStorage.getItem("token");
    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }

  async getUserChats(): Promise<ChatResponse[]> {
    const response = await axios.get(`${API_BASE_URL}/chats`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async getChatWithUser(userId: number): Promise<ChatResponse> {
    const response = await axios.get(`${API_BASE_URL}/chats/${userId}`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async sendMessage(messageRequest: MessageRequest): Promise<Message> {
    const response = await axios.post(`${API_BASE_URL}/chats/messages`, messageRequest, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async markMessagesAsRead(chatId: number): Promise<void> {
    await axios.post(
      `${API_BASE_URL}/chats/${chatId}/read`,
      {},
      {
        headers: this.getAuthHeaders(),
      }
    );
  }

  async getChatMessages(
    chatId: number,
    page: number = 0,
    size: number = 20
  ): Promise<{ content: Message[]; totalPages: number; totalElements: number; last: boolean }> {
    const response = await axios.get(`${API_BASE_URL}/chats/${chatId}/messages`, {
      params: { page, size },
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }
}

export const chatService = new ChatService();
export type { Message, MessageRequest, ChatResponse };
