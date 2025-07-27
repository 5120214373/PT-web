"use client";
import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { useRouter } from "next/navigation";
import { Upload, Button, Input, Select } from "antd";
import type { UploadProps } from "antd/es/upload/interface";
import { UploadOutlined } from "@ant-design/icons";
import { useSeed } from "@/hooks/useSeed";
import { useSeedPublishStore } from "@/store/seedPublishStore";
import { STYLES } from "@/constants/buttonStyles";
import { tagMap } from "@/constants/tags";
import { categoryMap } from "@/constants/categories";
import toast from "react-hot-toast";
const { TextArea } = Input;
const { Option } = Select;

export default function SeedPublish() {
  const router = useRouter();
  const { publishSeedMutation } = useSeed();
  const [uploading, setUploading] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState(false);
  const allTags = Object.values(tagMap);
  const categories = Object.keys(categoryMap);
  // 使用 Zustand 的状态管理
  const {
    formData,
    fileList,
    normalFileList,
    updateFormData,
    setFileList,
    setNormalFileList,
    resetState,
  } = useSeedPublishStore();

  // 如果发布成功则重置状态，这样下次进入时是干净的表单
  useEffect(() => {
    return () => {
      if (publishSuccess) {
        resetState();
      }
    };
  }, [publishSuccess, resetState]);

  // 提交表单，发布种子
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 检查是否有任何一种文件
    const hasTorrentFile = fileList.length > 0;
    const hasNormalFile = normalFileList.length > 0;
    if (!hasTorrentFile && !hasNormalFile) {
      toast.error("请上传文件");
      return;
    }
    // 检查必填字段
    if (!formData.name) {
      toast.error("请填写种子名称");
      return;
    }

    setUploading(true);
    try {
      // 根据文件类型选择对应的文件
      const file = hasTorrentFile
        ? fileList[0]?.originFileObj
        : normalFileList[0]?.originFileObj;
      if (!file) {
        toast.error("文件上传失败");
        return;
      }

      // 调用发布种子异步函数
      const result = await publishSeedMutation.mutateAsync({
        file,
        data: {
          ...formData,
          fileType: hasTorrentFile ? "torrent" : "normal",
        },
      });
      //返回值判断
      if (result.success) {
        setPublishSuccess(true);
        toast.success("种子发布成功");
        setTimeout(() => {
          router.push("/home/seed");
        }, 1500);
      } else {
        toast.error("种子发布失败");
      }
    } catch (error) {
      console.error("种子发布失败:", error);
      toast.error("种子发布失败");
    } finally {
      setUploading(false);
    }
  };

  // torrent文件上传
  const handleFileChange: UploadProps["onChange"] = (info) => {
    let newFileList = [...info.fileList];
    newFileList = newFileList.slice(-1);

    // 检查文件类型
    newFileList = newFileList.filter((file) => {
      const isValidType =
        file.type === "application/x-bittorrent" ||
        (file.name && file.name.endsWith(".torrent"));
      if (!isValidType) {
        toast.error("只能上传.torrent文件");
        return false;
      }
      return true;
    });
    setFileList(newFileList);
    setNormalFileList([]);
  };

  // 普通文件上传，只能上传一个文件
  const handleNormalFileChange: UploadProps["onChange"] = (info) => {
    let newFileList = [...info.fileList];
    newFileList = newFileList.slice(-1);
    setNormalFileList(newFileList);
    setFileList([]);
  };

  return (
    <Navbar name="种子中心">
      <div
        className={`bg-gradient-to-b ${STYLES.THEME.primary.main_border_from} to-white rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.08)] p-8 max-w-10xl mx-auto fade-in`}
      >
        <div
          className={`flex items-center justify-between mb-8 pb-4 border-b ${STYLES.THEME.primary.unselectedHover_border}`}
        >
          <h1
            className={`text-2xl font-bold ${STYLES.THEME.primary.input_text} flex items-center`}
          >
            发布种子
          </h1>
          <div
            className={`text-sm text-[#6B7C79] ${STYLES.THEME.primary.unselected_bg} px-3 py-1.5 rounded-full flex items-center shadow-sm`}
          >
            <span className="font-medium">提示：</span>
            完整的信息可以提高资源被找到的几率
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-8">
          <fieldset disabled={uploading || publishSuccess}>
            <div className="grid grid-cols-1 gap-8">
              <div className="space-y-6">
                <div
                  className="grid grid-cols-1 md:grid-cols-4 gap-6 slide-in-bottom"
                  style={{ animationDelay: "0.1s" }}
                >
                  {/* 名称 */}
                  <div
                    className={`bg-[#F9FAF9] p-5 rounded-xl border ${STYLES.THEME.primary.unselectedHover_border} hover:${STYLES.THEME.primary.bg1_border} hover:shadow-md transition-all duration-300 h-full flex flex-col justify-between group`}
                  >
                    <div>
                      <label
                        className={`flex items-center text-sm font-semibold ${STYLES.THEME.primary.input_text} mb-3 group-hover:${STYLES.THEME.primary.bg1_text} transition-colors`}
                      >
                        名称 <span className="text-[#E67E65] ml-1">*</span>
                      </label>
                      <Input
                        value={formData.name}
                        onChange={(e) =>
                          updateFormData({ name: e.target.value })
                        }
                        className="w-full"
                        required
                        placeholder="请输入种子名称"
                        size="large"
                      />
                    </div>
                    <div className="text-xs text-[#6B7C79] mt-3 flex items-center">
                      注：清晰、简洁的名称有助于用户发现资源
                    </div>
                  </div>
                  {/* 文件上传区域 */}
                  <div
                    className={`bg-[#F9FAF9] p-5 rounded-xl border ${STYLES.THEME.primary.unselectedHover_border} hover:${STYLES.THEME.primary.bg1_border} hover:shadow-md transition-all duration-300 h-full flex flex-col justify-between group`}
                  >
                    <div>
                      <label
                        className={`text-sm font-semibold ${STYLES.THEME.primary.input_text} mb-3 group-hover:${STYLES.THEME.primary.bg1_text} transition-colors`}
                      >
                        文件上传 <span className="text-[#E67E65] ml-1">*</span>
                      </label>

                      <div className="space-y-4 flex">
                        {/* Torrent文件上传 */}
                        <div
                          className={`border border-dashed rounded-xl p-4 transition-all duration-300 
                          ${
                            fileList.length > 0
                              ? `bg-[#EFF6F4] ${STYLES.THEME.primary.bg1_border} shadow-sm animate-pulse-once`
                              : "border-[#D0D8D6] bg-white hover:border-[#A2B1AF] hover:shadow-sm"
                          }`}
                        >
                          <Upload
                            fileList={fileList}
                            onChange={handleFileChange}
                            beforeUpload={() => false}
                            accept=".torrent"
                            maxCount={1}
                            className="flex flex-col justify-center"
                          >
                            <Button
                              icon={<UploadOutlined />}
                              className="morandy-secondary-button"
                              size="large"
                            >
                              .torrent文件
                            </Button>
                          </Upload>
                        </div>
                          <div className="flex items-center px-3 text-sm text-[#8CA29F] font-medium">
                            或者
                          </div>
                        {/* 普通文件上传 */}
                        <div
                          className={`border border-dashed rounded-xl p-4 transition-all duration-300 
                          ${
                            normalFileList.length > 0
                              ? `bg-[#EFF6F4] ${STYLES.THEME.primary.bg1_border} shadow-sm animate-pulse-once`
                              : "border-[#D0D8D6] bg-white hover:border-[#A2B1AF] hover:shadow-sm"
                          }`}
                        >
                          <Upload
                            fileList={normalFileList}
                            onChange={handleNormalFileChange}
                            beforeUpload={() => false}
                            maxCount={1}
                            className="flex flex-col justify-center"
                          >
                            <Button
                              icon={<UploadOutlined />}
                              className="morandy-primary-button"
                              size="large"
                            >
                              普通文件
                            </Button>
                          </Upload>
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-[#6B7C79] mt-3 flex items-center">
                      注：请选择一种文件类型上传，二选一即可
                    </div>
                  </div>              
                  {/* 价格 */}
                  <div
                    className={`bg-[#F9FAF9] p-5 rounded-xl border ${STYLES.THEME.primary.unselectedHover_border} hover:${STYLES.THEME.primary.bg1_border} hover:shadow-md transition-all duration-300 h-full flex flex-col justify-between group`}
                  >
                    <div>
                      <label
                        className={`flex items-center text-sm font-semibold ${STYLES.THEME.primary.input_text} mb-3 group-hover:${STYLES.THEME.primary.bg1_text} transition-colors`}
                      >
                        价格
                      </label>
                      <Input
                        type="number"
                        min={0}
                        value={formData.price}
                        onChange={(e) =>
                          updateFormData({
                            price: Number(e.target.value),
                          })
                        }
                        className="w-full"
                        placeholder="请输入价格（0表示免费）"
                        addonAfter={
                          <span
                            className={`${STYLES.THEME.primary.bg1_text} font-medium`}
                          >
                            积分
                          </span>
                        }
                        size="large"
                      />
                    </div>
                    <div className="text-xs text-[#6B7C79] mt-3 flex items-center">
                      注：输入0表示免费资源
                    </div>
                  </div>

                  {/* 分类 */}
                  <div
                    className={`bg-[#F9FAF9] p-5 rounded-xl border ${STYLES.THEME.primary.unselectedHover_border} hover:${STYLES.THEME.primary.bg1_border} hover:shadow-md transition-all duration-300 h-full flex flex-col justify-between group`}
                  >
                    <div>
                      <label
                        className={`flex items-center text-sm font-semibold ${STYLES.THEME.primary.input_text} mb-3 group-hover:${STYLES.THEME.primary.bg1_text} transition-colors`}
                      >
                        分类
                      </label>
                      <Select
                        value={formData.category}
                        onChange={(value) =>
                          updateFormData({ category: value })
                        }
                        className="w-full"
                        placeholder="请选择分类"
                        size="large"
                        classNames={{
                          popup: {
                            root: `rounded-xl border ${STYLES.THEME.primary.unselectedHover_border} shadow-lg`,
                          },
                        }}
                      >
                        {categories.map((category) => (
                          <Option key={category} value={category}>
                            {category}
                          </Option>
                        ))}
                      </Select>
                    </div>
                    <div className="text-xs text-[#6B7C79] mt-3 flex items-center">
                      注：选择合适的分类可以帮助用户更快找到您的资源
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* 标签 */}
            <div
              className={`mt-4 bg-[#F9FAF9] p-5 rounded-xl border ${STYLES.THEME.primary.unselectedHover_border} hover:${STYLES.THEME.primary.bg1_border} hover:shadow-md transition-all duration-300 group slide-in-bottom`}
              style={{ animationDelay: "0.2s" }}
            >
              <label
                className={`flex items-center text-sm font-semibold ${STYLES.THEME.primary.input_text} mb-3 group-hover:${STYLES.THEME.primary.bg1_text} transition-colors`}
              >
                标签
                <span className="text-xs font-normal text-[#8CA29F] ml-1">
                  (最多选择5个)
                </span>
              </label>
              <div
                className={`p-4 bg-white rounded-lg border ${STYLES.THEME.primary.unselectedHover_border} mb-4 shadow-sm`}
              >
                <div className="flex flex-wrap gap-2 mb-3">
                  {allTags.map((tag) => (
                    <div
                      key={tag}
                      onClick={() => {
                        const currentTags = [...(formData.tags || [])];
                        if (currentTags.includes(tag)) {
                          // 如果已选中，则移除
                          updateFormData({
                            tags: currentTags.filter((t) => t !== tag),
                          });
                        } else {
                          // 如果未选中，则添加
                          if (currentTags.length >= 5) {
                            toast.error("最多只能选择5个标签");
                            return;
                          }
                          updateFormData({
                            tags: [...currentTags, tag],
                          });
                        }
                      }}
                      className={`cursor-pointer px-3 py-1.5 rounded-full text-sm transition-all duration-300 ${
                        (formData.tags || []).includes(tag)
                          ? `${STYLES.THEME.primary.bg} text-white shadow-md transform hover:scale-105 hover:shadow-lg`
                          : `${STYLES.THEME.primary.unselected_bg} text-[#556B66] hover:bg-[#E6EAE8] hover:shadow-sm hover:translate-y-[-2px]`
                      }`}
                    >
                      {tag}
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-[#EFF6F4] rounded-lg p-4 border border-[#D5E3DE] shadow-sm">
                <div className="flex items-start">
                  <div
                    className={`text-sm font-medium ${STYLES.THEME.primary.input_text} mr-3 mt-1`}
                  >
                    已选标签:
                  </div>
                  {(formData.tags || []).length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {(formData.tags || []).map((tag) => (
                        <span
                          key={tag}
                          className={`inline-flex items-center px-3 py-1.5 ${STYLES.THEME.primary.bg} text-white text-sm rounded-full shadow-md transition-all duration-300 hover:shadow-lg hover:translate-y-[-2px]`}
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateFormData({
                                tags: (formData.tags || []).filter(
                                  (t) => t !== tag
                                ),
                              });
                            }}
                            className={`cursor-pointer ml-1 bg-white ${STYLES.THEME.primary.bg1_text} rounded-full w-5 h-5 flex items-center justify-center hover:${STYLES.THEME.primary.unselected_bg} transition-colors`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-1 flex items-center text-sm text-[#8CA29F] italic">
                      未选择任何标签
                    </div>
                  )}
                </div>
              </div>
            </div>
            {/* 描述 */}
            <div
              className={`mt-4 bg-[#F9FAF9] p-5 rounded-xl border ${STYLES.THEME.primary.unselectedHover_border} hover:${STYLES.THEME.primary.bg1_border} hover:shadow-md transition-all duration-300 group slide-in-bottom`}
              style={{ animationDelay: "0.3s" }}
            >
              <label
                className={`flex items-center text-sm font-semibold ${STYLES.THEME.primary.input_text} mb-3 group-hover:${STYLES.THEME.primary.bg1_text} transition-colors`}
              >
                描述
              </label>
              <TextArea
                value={formData.description}
                onChange={(e) =>
                  updateFormData({ description: e.target.value })
                }
                className="w-full"
                rows={5}
                placeholder="资源的详细描述，包括内容简介、格式信息、字幕情况等"
              />
            </div>
          </fieldset>
          {/* 按钮区域 */}
          <div
            className={`flex justify-end gap-4 pt-6 border-t ${STYLES.THEME.primary.unselectedHover_border} mt-8`}
          >
            <Button
              onClick={() => router.push("/home/seed")}
              className="morandy-gray-button"
              size="large"
              disabled={uploading || publishSuccess}
            >
              取消
            </Button>
            <Button
              htmlType="submit"
              loading={uploading}
              disabled={publishSuccess}
              className={
                publishSuccess
                  ? `${STYLES.THEME.primary.bg1_bg} ${STYLES.THEME.primary.bg2_bg} text-white shadow-lg`
                  : "morandy-primary-button"
              }
              size="large"
            >
              {uploading ? (
                <span className="flex items-center">
                  <span className="loading-shimmer h-4 w-4 rounded-full mr-2"></span>
                  发布中...
                </span>
              ) : publishSuccess ? (
                "发布成功"
              ) : (
                "发布种子"
              )}
            </Button>
          </div>
        </form>
      </div>
    </Navbar>
  );
}
