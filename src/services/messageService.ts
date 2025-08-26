import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import auth from "@/utils/auth";

const WS_URL = "http://localhost:8080/ws"; // 注意这里是 http，不是 ws

let stompClient: Client | null = null;
export function connect(userId: string) {
  if (stompClient?.active) {
    return;
  }

  stompClient = new Client({
    webSocketFactory: () => new SockJS(WS_URL),
    connectHeaders: {
      userId: userId ,
    token: auth.getToken() || ""
  },
    reconnectDelay: 5000,
    onConnect: () => {
      console.log('STOMP 内部：连接成功！');
      window.dispatchEvent(new CustomEvent('ws:connected'));

      // 订阅用户专属的私信队列
      stompClient?.subscribe(`/user/queue/messages/`, (message) => {
        try {
          const parsedMessage = JSON.parse(message.body);
          window.dispatchEvent(new CustomEvent('ws:message', { detail: parsedMessage }));
        } catch (e) {
          console.error("消息解析失败:", e);
        }
      });
    },

    onDisconnect: () => {
      console.log('STOMP 内部：连接断开！');
      window.dispatchEvent(new CustomEvent('ws:disconnected'));
    },

    onStompError: (frame) => {
      console.error('STOMP 内部：发生错误', frame);
      window.dispatchEvent(new CustomEvent('ws:disconnected'));
    },
  });

  stompClient.activate();
}

export function sendMessageWS(fromUserId: string, toUserId: string, content: string) {
  if (!stompClient?.active) {
    console.error('未连接 STOMP');
    return;
  }
  stompClient.publish({
    destination: '/app/send_message',
    body: JSON.stringify({
      fromUserId,
      toUserId,
      content,
    }),
  });
}