"use client";
import React, { useState } from "react";
import { toast } from "react-hot-toast";
import { useParams } from "next/navigation";
import { STYLES } from "@/constants";
import { Navbar, CommentSection, DownloadBountyButton,UserAvatar } from "@/components";
import { useSeed } from "@/hooks/useSeed";

export default function SeedDetailPage() {
  const params = useParams();
  const seedId = params?.id?.toString();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  
  const { useSeedDetail, rateSeedMutation, useMagnetLink } = useSeed();
  const { data: seedDetail, isLoading, isError, refetch } = useSeedDetail(seedId ? Number(seedId) : 0);
  const { data: magnetLink } = useMagnetLink(seedId ? Number(seedId) : undefined);
  const { mutate: rateSeed } = rateSeedMutation;

  // 初始化评分
  React.useEffect(() => {
    if (seedDetail?.score) {
      setRating(seedDetail.score);
    }
    if (seedDetail?.uploadTime) {
      const [year, month, day, hour, minute] = seedDetail.uploadTime;
      seedDetail.uploadTimeStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} `
       + `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    }
  }, [seedDetail]);

  // 提交评分
  const handleSubmitRating = async () => {
    if (rating === 0) {
      toast.error("请选择评分");
      return;
    }

    try {
      rateSeed(
        { seedId: Number(seedId), rating },
        {
          onSuccess: () => {
            toast.success(`感谢您的评分: ${rating}星`, {
              duration: 2000,
              icon: '⭐',
            });
            refetch();
          },
          onError: () => {
            toast.error("评分失败");
          }
        }
      );
    } catch (error) {
      console.error("评分失败:", error);
      toast.error("评分失败");
    }
  };

  if (isLoading) {
    return (
      <Navbar name="种子详情">
        <div className="bg-white rounded-lg shadow p-6 text-center">
          加载中...
        </div>
      </Navbar>
    );
  }
  
  if (isError || !seedDetail) {
    return (
      <Navbar name="种子中心">
        <div className="bg-white rounded-lg shadow p-6 text-center">
          未找到种子信息
          <div className="mt-3">
            <button 
              onClick={() => refetch()}
              className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700"
            >
              重试
            </button>
          </div>
        </div>
      </Navbar>
    );
  }

  return (
    <Navbar name="种子中心">
      <div className="bg-white rounded-lg shadow p-6">
        {/* 种子标题区域 */}
        <div className="mb-6 pb-4">
          <h1 className="text-2xl font-bold mb-2">{seedDetail.torrentName}</h1>
          <div className="text-gray-600 mb-3">
            {seedDetail.tagNames &&
              seedDetail.tagNames.map((tag, index) => (
                <span key={index} className="mx-1">
                  [{tag}]
                </span>
              ))}
          </div>
          {/* 简介 */}
          {seedDetail.torrentDescription && (
            <div className="mt-4 mb-2 bg-gray-50 p-4 rounded-lg">
              <h3 className="text-md font-semibold mb-2 text-teal-500 flex items-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 mr-2"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                剧情简介
              </h3>
              <p className="text-gray-700 leading-relaxed text-sm md:text-base">
                {seedDetail.torrentDescription}
              </p>
            </div>
          )}
        </div>
        {/* 操作按钮区域 */}
        <div className="flex flex-wrap gap-4 mb-6 pb-4">
          <div className="flex-1">
            <div className="flex align-items:center text-sm text-gray-500 gap-2 mb-2">
              <UserAvatar
                userId={seedDetail.uploaderId ? seedDetail.uploaderId.toString() : "0"}
                avatarUrl={seedDetail.uploaderAvatar}
                username={seedDetail.uploaderName}
                size="sm"
              />
              {seedDetail.uploaderName || "未知"}
            </div>
            <div className="text-sm text-gray-500 mb-1">
              磁力链接：{magnetLink}
            </div>
            <DownloadBountyButton id={seedDetail.torrentId}/>
          </div>
        </div>
        {/* 种子基本信息 */}
        <div className="mb-6 bg-gray-50 rounded-lg p-4 shadow-sm">
          <h2 className="text-lg font-semibold mb-4 text-gray-700 pb-2">
            种子信息
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-white p-3 rounded-md shadow-sm flex flex-col justify-between transition-all hover:shadow-md">
              <div className="text-sm text-gray-500 mb-1">大小</div>
              <div className="font-medium text-blue-600">{seedDetail.torrentSize}</div>
            </div>
            <div className="bg-white p-3 rounded-md shadow-sm flex flex-col justify-between transition-all hover:shadow-md">
              <div className="text-sm text-gray-500 mb-1">原价</div>
              <div className="font-medium text-blue-600">
                {seedDetail.originPrice}
              </div>
            </div>
            <div className="bg-white p-3 rounded-md shadow-sm flex flex-col justify-between transition-all hover:shadow-md">
              <div className="text-sm text-gray-500 mb-1">发布时间</div>
              <div className="font-medium text-blue-600">
                {seedDetail.uploadTimeStr}
              </div>
            </div>
            <div className="bg-white p-3 rounded-md shadow-sm flex flex-col justify-between transition-all hover:shadow-md">
              <div className="text-sm text-gray-500 mb-1">下载限制</div>
              <div className="font-medium text-blue-600">
                {seedDetail.downloadLimit || "无限制"}
              </div>
            </div>
            <div className="bg-white p-3 rounded-md shadow-sm flex flex-col justify-between transition-all hover:shadow-md">
              <div className="text-sm text-gray-500 mb-1">下载次数</div>
              <div className="font-medium text-blue-600">
                {seedDetail.downloadCount}
              </div>
            </div>
          </div>
        </div>        
        {/* 评分 */}
        <div className="mb-6 pb-4 bg-gray-50 p-5 rounded-lg shadow-sm">
          <h2 className="text-lg font-semibold mb-4 text-gray-700 pb-2 border-b border-gray-200">资源评分</h2>
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center mb-4 md:mb-0">
              <div className="mr-4 bg-white p-3 rounded-lg shadow-sm">
                <span className="text-3xl font-bold text-teal-600">
                  {seedDetail.score || 0}
                </span>
                <span className="text-gray-500">/5分</span>
              </div>
              <div className="text-gray-500">
                共有 <span className="font-medium">{seedDetail.originPrice || 0}</span> 人评分
              </div>
            </div>

            <div className="flex items-center">
              <div className="flex items-center mr-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    className="text-2xl focus:outline-none transition-all duration-200"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                  >
                    {star <= (hoverRating || rating) ? (
                      <span className="text-yellow-400">★</span>
                    ) : (
                      <span className="text-gray-300 hover:text-yellow-200">☆</span>
                    )}
                  </button>
                ))}
              </div>
              <button
                className={`${STYLES.THEME.primary.bg} cursor-pointer text-white rounded-lg shadow-md ${STYLES.THEME.primary.hover} transition-all duration-300 px-4 py-2`}
                onClick={handleSubmitRating}
              >
                提交评分
              </button>
            </div>
          </div>
        </div>
        {/* 评论区域 - 使用 CommentSection 组件 */}
        <div className="pt-6">
          {seedId && <CommentSection seedId={Number(seedId)} />}
        </div>
      </div>
    </Navbar>
  );
}
