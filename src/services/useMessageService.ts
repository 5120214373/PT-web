// 消息服务 Hook
import { create } from 'zustand';
import * as messageService from './messageService';

// 消息服务状态存储
interface MessageServiceState {
  connected: boolean;
  connect: (userId: string) => void;
  disconnect: () => void;
}

// 创建消息服务状态存储
export const useMessageService = create<MessageServiceState>((set) => ({
  connected: false,
  
  // 连接 WebSocket
  connect: (userId: string) => {
    // 自定义事件处理函数，用于将 WebSocket 消息分发到应用程序
    const handleMessage = (data: unknown) => {
      // 创建自定义事件并分发
      const event = new CustomEvent('ws_message_event', { detail: data });
      window.dispatchEvent(event);
    };
    
    // 调用实际的连接函数
    messageService.connect(userId, handleMessage);
    set({ connected: true });
  },
  
  disconnect: () => {
    set({ connected: false });
  }
}));

export default useMessageService;
