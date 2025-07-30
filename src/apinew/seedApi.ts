import request from "@/utils/request";
import auth from "@/utils/auth";
import axios from "axios";
import { getCategoryIdByName, getTagIdsByNames } from "@/constants";
import type { publishSeedData } from "@/types/seed";

export const seedApi = {
  // 获取推荐种子列表
  getRecommendSeeds: (page: number, size: number) =>
    request.get("/torrent/recommend", {
      params: { page, size },
    }),

  // 按关键词搜索种子
  getSeedListBySearch: (keyword: string, page: number, size: number) =>
    request.get("/torrent/search", {
      params: {
        keyword: keyword.trim(),
        page,
        size,
      },
    }),

  // 获取种子列表（带分类和标签筛选）
  getSeedList: (params: {
    category: string;
    tags?: string[];
    keywords?: string;
    page?: number;
    pageSize?: number;
  }) => {
    const categoryId = getCategoryIdByName(params.category);
    const tagIds = getTagIdsByNames(params.tags || []);

    if (!tagIds || tagIds.length === 0) {
      return request.get("/torrent/by-category", {
        params: {
          category_id: categoryId,
          page: params.page || 1,
          size: params.pageSize || 12,
        },
      });
    } else {
      return request.post("/torrent/filter", {
        categoryId: categoryId,
        tags: params.tags,
        page: params.page || 1,
        size: params.pageSize || 12,
      });
    }
  },

  // 获取种子详情
  getSeedDetail: (id: number) => request.get(`/torrent/info/${id}`),

  // 获取磁力链接
  getMagnetLink: (seedId: number) => request.get(`/torrent/download/${seedId}`),

  // 评分种子
  rateSeed: (seedId: number, rating: number) =>
    request.post("/api/values/ratings", {
      torrent_id: seedId,
      rating: rating,
      comment: "",
      weight_factor: 1,
    }),

  // 发布种子
  publishSeed: async (file: File, data: publishSeedData) => {
    const categoryId = getCategoryIdByName(data.category || "");
    const tagIds = getTagIdsByNames(data.tags || []);

    const formData = new FormData();
    formData.append("torrent_name", data.name);
    formData.append("category_id", categoryId || "0");
    formData.append("torrent_description", data.description);
    if (data.price !== undefined) {
      formData.append("origin_price", data.price.toString());
    }
    if (tagIds) {
      tagIds.forEach((tagId) => {
        formData.append("tag", tagId.toString());
      });
    } else {
      formData.append("tag", "");
    }

    const token = auth.getToken();
    let apiUrl = "";
    if (data.fileType === "normal") {
      apiUrl = "/torrent/upload-file";
      formData.append("file", file);
    } else if (data.fileType === "torrent") {
      apiUrl = "/torrent/upload-torrent";
      formData.append("torrent_file", file);
    }
    const res = await axios.post("http://localhost:8080" + apiUrl, formData, {
      headers: {
        Authorization: token ? `Bearer ${token}` : "",
      },
    });
    const torrentId = Number(res.data.data);
    const response = await request.get(`/torrent/download/${torrentId}`)
      .promise;
    const downloadUrl = response.data.downloadUrl;
    const success = await request.download(downloadUrl).promise;
    return success;
  },
};
