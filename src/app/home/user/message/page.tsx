"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Image from "next/image";
import { Navbar, DashboardLayout } from "@/components";
import {
  getConversations,
  getConversationMessages,
  markMessageAsRead,
} from "@/api/message";
import { useMessageService } from "@/services/useMessageService";
import { useMessageStore } from "@/store/messageStore";
import { Conversation, Message } from "@/types/message";
import { useUser } from "@/hooks/useUser";
import { sendMessageWS } from "@/services/messageService";

export default function MessagePage() {
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected'>();
  const [currentUser, setCurrentUser] = useState<{
    id: number;
    username: string;
    avatarUrl?: string;
  } | null>(null);

  // 心跳和重连相关的ref
  const heartbeatTimer = useRef<NodeJS.Timeout | null>(null);
  const reconnectTimer = useRef<NodeJS.Timeout | null>(null);
  // 消息和WebSocket服务
  const messageService = useMessageService();
  const {
    toUser,
    deleteToUser,
    conversations,
    currentConversation,
    messages,
    setCurrentConversation,
    upsertConversation,
    addMessage,
    setMessagesForConversation,
  } = useMessageStore();

  // 自动滚动到最新消息
  const messagesEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, currentConversation]);

  // 心跳机制函数
  const stopHeartbeat = useCallback(() => {
    if (heartbeatTimer.current) {
      clearInterval(heartbeatTimer.current);
      heartbeatTimer.current = null;
    }
  }, []);

  const startHeartbeat = useCallback(() => {
    stopHeartbeat(); // 先停止之前的心跳
    heartbeatTimer.current = setInterval(() => {
      if (messageService.connected) {
        try {
         const heartbeatMessage = {
          type: 'ping',
          timestamp: Date.now(),
        };
        if(currentUser) {
          sendMessageWS(
            currentUser.id.toString(),
            '',
            JSON.stringify(heartbeatMessage)
          );
        }
        } catch (error) {
          console.warn('心跳发送失败:', error);
        }
      }
    }, 30000);
  }, [messageService, stopHeartbeat,sendMessageWS,currentUser]);

  // 重连机制
  const attemptReconnect = useCallback(() => {    
    reconnectTimer.current = setTimeout(() => {
      if (currentUser) {
        messageService.connect(currentUser.id.toString());
      }
    }, 3000);
  }, [currentUser, messageService]);

  useEffect(() => {
     const handleConnect = () => {
      setConnectionStatus('connected');
    };
    const handleDisconnect = () => {
      setConnectionStatus('disconnected');
    };
    window.addEventListener('ws:connected',handleConnect);
    window.addEventListener('ws:disconnected', handleDisconnect);
    return () => {
      window.removeEventListener('ws:connected', handleConnect);
      window.removeEventListener('ws:disconnected', handleDisconnect);
    };
  }, []);

  useEffect(() => {
      switch (connectionStatus) {
        case 'connected':
          startHeartbeat(); // 连接成功后开始心跳
          loadConversations()
          break;
        case 'disconnected':
          stopHeartbeat();
          attemptReconnect(); // 开始重连
          break;
        default:
          break;
      }
    return () => {
      stopHeartbeat();
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current);
      }
    };
  }, [attemptReconnect, startHeartbeat, stopHeartbeat,connectionStatus]);

  // 获取用户信息并连接WebSocket
  const { useUserProfile } = useUser();
  const { data: userProfile } = useUserProfile();
  useEffect(() => {
    if (userProfile) {
      setCurrentUser({
        id: userProfile.id,
        username: userProfile.username,
        avatarUrl: userProfile.avatarUrl,
      });
      messageService.connect(userProfile.id.toString());
    }
    return () => {
      messageService.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userProfile]);

  // 加载会话列表
  const loadConversations = async () => {
    setLoading(true);
    try {
      const data = await getConversations();
      // 更新会话列表
      data.forEach((conversation) => {
        upsertConversation(conversation);
      });
      if (toUser !== null) {
        // 如果有指定的用户，尝试创建或选择会话
        const existingConversation = data.find(
          (c) => c.participantId === toUser.id.toString()
        );
        if (existingConversation) {
          setCurrentConversation(existingConversation.id);
          loadMessages(existingConversation.id);
        } else {
          // 创建新会话-类乐观更新
          const newConversation: Conversation = {
            id: (0).toString(), // 临时ID
            currentUserId: currentUser ? currentUser.id.toString() : "",
            participantId: toUser.id.toString(),
            participantName: toUser.name,
            participantAvatar: toUser.avatar || "",
            unreadCount: 0,
          };
          upsertConversation(newConversation);
          setCurrentConversation(newConversation.id);
        }
        deleteToUser();
      }
      else if (data.length > 0 && !currentConversation) {
        setCurrentConversation(data[0].id);
        loadMessages(data[0].id);
      }
    } catch (error) {
      console.error("加载会话列表失败:", error);
    } finally {
      setLoading(false);
    }
  };

  //加载对话中的消息
  const loadMessages = async (conversationId: string) => {
    setMessagesForConversation(conversationId, []);
    try {
      const data = await getConversationMessages(conversationId);
      data.forEach((message) => {
        addMessage(message);
      });
    } catch (error) {
      console.error("加载消息失败:", error);
    }
  };
  // 监听WebSocket消息事件
  useEffect(() => {
    const handleWebSocketMessage = (event: CustomEvent) => {
      // 适配后端返回格式
      const msg = event.detail;
      // sentAt 解析为时间戳
      let timestamp = msg.timestamp;
      if (!timestamp && msg.sentAt) {
        timestamp = new Date(msg.sentAt).getTime();
      }
      // 组装成 Message 类型
      const message: Message = {
        id: msg.id?.toString?.() || "",
        content: msg.content,
        senderId: msg.fromUserId?.toString?.() || "",
        receiverId: msg.toUserId?.toString?.() || "",
        senderName: msg.fromUserName,
        senderAvatar: msg.fromUserAvatar,
        timestamp,
        read: msg.isRead,
      };
      addMessage(message);
    };

    window.addEventListener(
      "ws_message_event",
      handleWebSocketMessage as EventListener
    );

    return () => {
      window.removeEventListener(
        "ws_message_event",
        handleWebSocketMessage as EventListener
      );
    };
  }, [addMessage]);

  // 切换会话
  const handleSelectConversation = (conversationId: string) => {
    setCurrentConversation(conversationId);
    loadMessages(conversationId);
  };

  // 发送消息
  const handleSendMessage = async () => {
    if (!newMessage.trim() || !currentConversation || !currentUser) return;
    
    // 检查连接状态
    if (!messageService.connected) {
      return;
    }
    
    setSending(true);
    try {
      // 找到当前会话
      const conversation = conversations.find(
        (c) => c.id === currentConversation
      );
      if (!conversation) return;

      // 构造本地消息对象用于显示
      const message = {
        id: Date.now().toString(), // 临时ID
        content: newMessage.trim(),
        senderId: currentUser.id.toString(),
        receiverId: conversation.participantId,
        senderName: currentUser.username,
        senderAvatar: currentUser.avatarUrl,
        timestamp: Date.now(),
        read: false,
        conversationId: conversation.id,
      };
      addMessage(message);

      // 通过WebSocket发送消息
      sendMessageWS(
        currentUser.id.toString(),
        conversation.participantId,
        newMessage.trim()
      );
      setNewMessage("");
    } catch (error) {
      console.error("发送消息失败:", error);
    } finally {
      setSending(false);
    }
  };
  
  // 渲染会话项
  const renderConversationItem = (conversation: Conversation) => {
    const isActive = currentConversation === conversation.id;
    if(conversation.participantId!==currentUser?.id.toString() && conversation.lastMessage && conversation.lastMessage.id)
      markMessageAsRead(conversation.lastMessage.id);
    return (
      <div
        key={conversation.id}
        className={`flex items-center p-3 border-b cursor-pointer hover:bg-gray-100 ${
          isActive ? "bg-gray-100" : ""
        }`}
        onClick={() => handleSelectConversation(conversation.id)}
      >
        <div className="w-10 h-10 rounded-full bg-teal-500 flex items-center justify-center text-white mr-3 overflow-hidden relative">
          {conversation.participantAvatar ? (
            <Image
              src={conversation.participantAvatar}
              alt={conversation.participantName || "用户"}
              width={40}
              height={40}
              className="w-full h-full object-cover"
            />
          ) : (
            <span>
              {conversation.participantName
                ? conversation.participantName.charAt(0).toUpperCase()
                : "U"}
            </span>
          )}
        </div>
        <div className="flex-1">
          <div className="flex justify-between">
            <h3 className="font-medium">{conversation.participantName}</h3>
            {conversation.unreadCount > 0 && (
              <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                {conversation.unreadCount}
              </span>
            )}
          </div>
          {/* 最后一条消息和时间 */}
          {conversation.lastMessage && (
            <div className="text-xs text-gray-500">
              <div>{conversation.lastMessage.content}</div>
              <div>{conversation.lastMessage.timestamp ?? ""}</div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // 渲染消息气泡，key 唯一
  const renderMessage = (message: Message, index: number) => {
    if (!currentUser) return null;
    const isSender = message.senderId === currentUser.id.toString();
    return (
      <div
        key={message.id ? message.id : index}
        className={`flex mb-4 ${isSender ? "justify-end" : "justify-start"}`}
      >
        {!isSender && (
          <div className="w-8 h-8 rounded-full mr-2 overflow-hidden bg-gray-300 flex items-center justify-center relative">
            {message.senderAvatar ? (
              <Image
                src={message.senderAvatar}
                alt={message.senderName || "用户"}
                width={32}
                height={32}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-white text-sm">
                {message.senderName
                  ? message.senderName.charAt(0).toUpperCase()
                  : "U"}
              </span>
            )}
          </div>
        )}
        <div
          className={`max-w-[70%] p-3 rounded-lg shadow ${
            isSender
              ? "bg-teal-500 text-white rounded-br-none"
              : "bg-gray-100 text-gray-900 rounded-bl-none"
          }`}
        >
          <div>{message.content}</div>
          <div className="flex items-center mt-1 text-xs">
            <span className={isSender ? "text-teal-100" : "text-gray-500"}>
              {message.timestamp}
            </span>
            {isSender && (
              <span className="ml-2">
                {message.read ? (
                  <span className="text-green-300">已读</span>
                ) : (
                  <span className="text-gray-300">未读</span>
                )}
              </span>
            )}
          </div>
        </div>
        {isSender && (
          <div className="w-8 h-8 rounded-full ml-2 overflow-hidden bg-teal-600 flex items-center justify-center relative">
            {currentUser?.avatarUrl ? (
              <Image
                src={currentUser.avatarUrl}
                alt={currentUser.username}
                width={32}
                height={32}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-white text-sm">
                {currentUser?.username.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        )}
      </div>
    );
  };
  const selectedConversation = conversations.find(
    (c) => c.id === currentConversation
  );

  // 筛选当前会话的消息
  const currentUserId = currentUser?.id?.toString?.() || "";
  const friendId = selectedConversation?.participantId?.toString?.() || "";
  const currentMessages = currentConversation
    ? (messages[currentConversation] || [])
        .filter((msg) => {
          return (
            (msg.senderId === currentUserId && msg.receiverId === friendId) ||
            (msg.senderId === friendId && msg.receiverId === currentUserId)
          );
        })
        : [];

  return (
    <Navbar name="个人中心">
      <DashboardLayout title="私信">
        <div className="bg-white rounded-lg shadow overflow-hidden h-[calc(100vh-180px)] flex">
          {/* 会话列表 */}
          <div className="w-1/4 border-r overflow-y-auto">
            <div>
              {loading ? (
                <div className="p-4 text-center text-gray-500">加载中...</div>
              ) : conversations.length === 0 ? (
                <div className="p-4 text-center text-gray-500">暂无对话</div>
              ) : (
                conversations.map(renderConversationItem)
              )}
            </div>
          </div>

          {/* 消息区域 */}
          <div className="flex-1 flex flex-col">
            {/* 对话头部 */}
            <div className="p-4 border-b flex items-center">
                <h2 className="text-lg font-semibold">{selectedConversation ? selectedConversation.participantName : '请选择一个对话'}</h2>
            </div>

            {/* 消息列表 */}
            <div className="flex-1 overflow-y-auto p-4">
              {currentConversation ? (
                currentMessages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-gray-500">
                    暂无消息，发送一条消息开始对话吧
                  </div>
                ) : (
                  <>
                    {currentMessages.map((message, index) =>
                      renderMessage(message, index)
                    )}
                    <div ref={messagesEndRef} />
                  </>
                )
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500">
                  请选择一个对话
                </div>
              )}
            </div>

            {/* 消息输入区域 */}
            {currentConversation && (
              <div className="p-4 border-t">
                <div className="flex">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                    placeholder="输入消息..."
                    className="flex-1 p-2 border rounded-l-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    disabled={sending}
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={sending || !newMessage.trim()}
                    className="bg-teal-500 text-white px-4 py-2 rounded-r-lg hover:bg-teal-600 disabled:bg-gray-300"
                  >
                    {sending ? "发送中..." : "发送"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </DashboardLayout>
    </Navbar>
  );
}
