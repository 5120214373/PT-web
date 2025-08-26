// src/store/messageStore.ts
import { create } from 'zustand';
import { Message, Conversation } from '@/types/message';

interface MessageStore {
  conversations: Conversation[];
  currentConversation: string | null; // 当前选中的对话ID
  messages: Record<string, Message[]>; // 按对话ID存储消息列表
  toUser: {id: string, name: string, avatar: string} | null; // 当前对话的用户信息 
  setToUser: (user: {id: string, name: string, avatar: string} | null) => void; // 设置当前对话的用户信息
  deleteToUser: () => void; // 删除当前对话的用户信息

  // 添加或更新对话
  upsertConversation: (conversation: Conversation) => void;

  // 添加消息
  addMessage: (message: Message) => void;

  // 设置当前对话
  setCurrentConversation: (conversationId: string | null) => void;

  // 清空并设置某会话的消息
  setMessagesForConversation: (conversationId: string, messages: Message[]) => void;
}

export const useMessageStore = create<MessageStore>((set) => ({
  conversations: [],
  currentConversation: null,
  messages: {},
  toUser: null,
  setToUser: (user) => set({ toUser: user }),
  deleteToUser: () => set({ toUser: null }),

  upsertConversation: (conversation) => {
    set((state) => {
      const index = state.conversations.findIndex(c => c.id === conversation.id);
      if (index > -1) {
        // 更新已有对话
        const updatedConversations = [...state.conversations];
        updatedConversations[index] = {
          ...updatedConversations[index],
          ...conversation
        };
        return { conversations: updatedConversations };
      } else {
        // 添加新对话
        return {
          conversations: [...state.conversations, conversation],
          messages: {
            ...state.messages,
            [conversation.id]: []
          }
        };
      }
    });
  },

  addMessage: (message) => {
    set((state) => {
      const conversationId = message.conversationId;
      if (!conversationId) {
        return state;
      }

      // 检查是否已存在该消息，避免重复添加
      const conversationMessages = state.messages[conversationId] || [];
      if (conversationMessages.some(m => m.id === message.id)) {
        return state;
      }

      // 将消息添加到对应的会话消息列表中
      const updatedMessages = {
        ...state.messages,
        [conversationId]: [...conversationMessages, message]
      };

      // 更新会话列表中的最新消息和未读数
      const currentUserId = getCurrentUserId();
      const updatedConversations = state.conversations.map(conv => {
        if (conv.id === conversationId) {
          const isUnread = message.senderId !== currentUserId && !message.read;
          return {
            ...conv,
            lastMessage: message,
            unreadCount: isUnread ? conv.unreadCount + 1 : conv.unreadCount
          };
        }
        return conv;
      });

      return {
        messages: updatedMessages,
        conversations: updatedConversations
      };
    });
  },

  setCurrentConversation: (conversationId) => {
    set({ currentConversation: conversationId });
    // 标记该对话的消息为已读
    //todo
  },

  setMessagesForConversation: (conversationId, messages) => set((state) => ({
    messages: {
      ...state.messages,
      [conversationId]: messages
    }
  })),
}));
// 健壮的用户ID获取
function getCurrentUserId(): string {
  if (typeof window !== 'undefined') {
    const userInfo = localStorage.getItem('userInfo');
    if (userInfo) {
      try {
        const user = JSON.parse(userInfo);
        if (user && user.id !== undefined && user.id !== null) {
          return user.id.toString();
        }
      } catch (e) {
        console.error('解析用户信息失败', e);
      }
    }
  }
  return '';
}