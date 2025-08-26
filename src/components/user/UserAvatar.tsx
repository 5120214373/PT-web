"use client";

import React, { useState } from "react";
import Image from 'next/image';
import { useRouter } from "next/navigation";
import { useMessageStore } from "@/store/messageStore";

interface UserAvatarProps {
  userId: string;
  avatarUrl?: string;
  username?: string;
}

const UserAvatar: React.FC<UserAvatarProps> = ({
  userId,
  avatarUrl,
  username = "",
}) => {
  const [showPopup, setShowPopup] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // 点击头像打开弹窗
  const handleAvatarClick = () => {
    setShowPopup(true);
  };
  // 关闭弹窗
  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowPopup(false);
  };

  // 跳转到私信页面
  const { setToUser } = useMessageStore();
  const handleSendMessage = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (loading) return;

    try {
      setLoading(true);
      setToUser({ id: userId, name: username, avatar: avatarUrl || '' });
      setShowPopup(false);
      router.push(`/home/user/message`);
    } catch (error) {
      console.error("跳转失败:", error);
    } finally {
      setLoading(false);
    }
  };

  // 获取用户名首字母作为头像占位符
  const getInitial = () => {
    return username ? username.charAt(0).toUpperCase() : "?";
  };

  return (
    <div className="relative inline-block">
      {/* 头像 */}
      <div
        className={`w-10 h-10 rounded-full bg-teal-500 flex items-center justify-center text-white cursor-pointer`}
        onClick={handleAvatarClick}
      >
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt={username || "用户头像"}
            width="40"
            height="40"
            className="rounded-full object-cover w-full h-full"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = "none";
              if (target.parentElement) {
                target.parentElement.textContent = getInitial();
              }
            }}
          />
        ) : (
          <span>{getInitial()}</span>
        )}
      </div>

      {/* 弹出窗口 */}
      {showPopup && (
        <>
          {/* 透明遮罩，点击关闭弹窗 */}
          <div className="fixed inset-0 z-10" onClick={handleClose} />

          {/* 弹窗部分 */}
          <div className="absolute z-20 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 p-2">
            <div className="flex flex-col">
              <button
                className="w-full cursor-pointer text-left px-4 py-2 text-sm text-gray-700 hover:bg-teal-100 hover:text-teal-900 rounded-md transition-colors"
                onClick={handleSendMessage}
                disabled={loading}
              >
                {loading ? "处理中..." : "发送消息"}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default UserAvatar;
