import request from "@/utils/request";
import { Message, Conversation } from "@/types/message";

/**
 * 获取用户对话列表
 * @returns Promise<Conversation[]> 对话列表
 */
export async function getConversations(): Promise<Conversation[]> {
  try {
    const response = await request.get(
        "/api/messages/conversations"
    ).promise;
    const arr = response?.data?.data || response?.data || [];
    const res: Conversation[] = arr.map((item: any) => ({
      id: item.id?.toString?.() || "",
      participantId: item.user2Id?.toString?.() || "",
      participantName: item.user2Name || "",
      participantAvatar: item.user2Avatar || "",
      lastMessage: item.lastMessage
          ? {
            content: item.lastMessage,
            timestamp: item.lastMessageTime
                ? item.lastMessageTime.join("-")
                : undefined,
            read: true,
          }
          : undefined,
      unreadCount: item.unreadCountUser1 || 0,
    }));
    return res;
  } catch (error) {
    console.error("获取对话列表失败:", error);
    throw error;
  }
}
/**
 * 获取指定对话的消息列表
 * @param conversationId 对话ID
 * @returns Promise<Message[]> 消息列表
 * */
export async function getConversationMessages(
    conversationId: string
): Promise<Message[]> {
  try {
    const response = await request.get(
        `/api/messages/conversations/${conversationId}`
    ).promise;
    console.log("getConversationMessages返回：", response);

    const arr = response?.data?.data || response?.data || [];
    const messages: Message[] = arr.map((item: any) => ({
      id: item.id?.toString?.() || "",
      content: item.content || "",
      senderId: item.fromUserId?.toString?.() || "",
      receiverId: item.toUserId?.toString?.() || "",
      senderName: item.fromUserName || "",
      senderAvatar: item.fromUserAvatar || "",
      timestamp: item.sentAt
          ? item.sentAt.join("-")
          : undefined,
      read: item.isRead,
      conversationId: item.conversationId?.toString?.() || "", 
    }));
    return messages;
  } catch (error) {
    console.error("获取对话消息失败:", error);
    throw error;
  }
}

/**
 * 标记消息为已读
 * @param messageId 消息ID
 * @returns Promise<{success: boolean}> 操作结果
 */
export async function markMessageAsRead(
    messageId: string
): Promise<{ success: boolean }> {
  try {
    await request.put(`/api/messages/${messageId}/read`).promise;
    return { success: true };
  } catch (error) {
    console.error("标记消息已读失败:", error);
    throw error;
  }
}