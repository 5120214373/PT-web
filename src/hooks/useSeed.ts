import { useMutation, useQuery, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { seedApi } from "@/apinew/seedApi"; 
import type { publishSeedData, SeedDetail, getSeedListParams } from "@/types/seed";
import { getCategoryNameById } from "@/constants/categories";
import { getTagNameById } from "@/constants/tags";

// 定义API返回的记录类型
export interface SeedRecord {
  torrentId: number;
  torrentName: string;
  torrentDescription: string;
  torrentSize: string | number;
  downloadCount: number;
  originPrice: number;
  score: number;
  torrentStatus?: string;
  status?:string;
  downloadLimit?: number;
  uploadTime?: string[];
  tagNames?: string[] ;
  tagIds?: string[];
  tags?: string[];
}
/**
 * 种子相关功能的 hook，包含获取种子列表、获取种子详情、发布种子等功能
 */
export function useSeed() {
  const queryClient = useQueryClient();
    // 获取推荐种子列表
  const useRecommendSeeds = (pageSize: number = 12) => useInfiniteQuery({
    queryKey: ["recommendSeedsInfinite"],
    queryFn: async ({ pageParam = 1 }) => {
      console.log("获取推荐种子，页码:", pageParam, "每页数量:", pageSize);
      const response = await seedApi.getRecommendSeeds(pageParam, pageSize).promise;
      console.log("获取推荐种子use:", response);
      const seeds = response.data.records || [];
      const total = response.data.total || seeds.length;
      const totalPages = response.data.pages || Math.ceil(total / pageSize);
      
      return {
        seeds,
        currentPage: pageParam,
        totalItems: total,
        totalPages,
        hasNextPage: pageParam < totalPages
      };
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasNextPage) return undefined;
      return lastPage.currentPage + 1;
    },
    initialPageParam: 1,
    refetchOnMount: true, // 组件挂载时重新获取数据
    refetchOnWindowFocus: false, // 窗口获取焦点时不重新获取数据
    staleTime: 5 * 60 * 1000, // 5分钟缓存
  });   
   // 按关键词搜索种子 - 无限滚动版本  ok 无无限滚动
  const useSeedSearch = (keyword: string, pageSize: number = 12) => useInfiniteQuery({
    queryKey: ["seedSearchInfinite", keyword],
    queryFn: async ({ pageParam = 1 }) => {
      if (!keyword || keyword.trim() === "") {
        return {
          seeds: [],
          currentPage: pageParam,
          totalItems: 0,
          totalPages: 0,
          hasNextPage: false
        };
      }
      
      console.log("搜索种子，关键词:", keyword, "页码:", pageParam, "每页数量:", pageSize);
      const response = await seedApi.getSeedListBySearch(keyword, pageParam, pageSize).promise;
      console.log("获取搜索种子use:", response);

      const seeds = response?.data?.items || [];
      const total = response?.data?.total || seeds.length;
      const totalPages = response?.data?.pages || Math.ceil(total / pageSize);
      
      return {
        seeds,
        currentPage: pageParam,
        totalItems: total,
        totalPages,
        hasNextPage: pageParam < totalPages
      };
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasNextPage) return undefined;
      return lastPage.currentPage + 1;
    },
    initialPageParam: 1,
    refetchOnMount: true, // 组件挂载时重新获取数据
    refetchOnWindowFocus: false, // 窗口获取焦点时不重新获取数据
    enabled: !!keyword && keyword.trim() !== "", // 只有当有关键词时才执行查询
    staleTime: 2 * 60 * 1000, // 2分钟缓存
  });   

   // 获取种子列表（带分类和标签筛选）
  const useSeedList = (params: {
    category: string;
    tags?: string[];
    keywords?: string;
    pageSize?: number;
  }) => useInfiniteQuery({
    queryKey: ["seedListInfinite", params.category, params.tags, params.keywords],
    queryFn: async ({ pageParam = 1 }) => {
      let torrents: Array<SeedRecord> = [];
      const pageSize = params.pageSize || 12;
      let total: number | undefined = undefined;
      
      // 准备API调用参数
      const apiParams = {
        ...params,
        page: pageParam,
        pageSize: pageSize
      };
      
      // 根据是否有标签选择不同的API调用
      if (!params.tags || params.tags.length === 0) {
        //无无限滚动
        const response = await seedApi.getSeedList(apiParams).promise;
        torrents = response?.data || [];
      } else {
        const response = await seedApi.getSeedList(apiParams).promise;
        torrents = response?.data?.items || [];
        total = response?.data?.total || torrents.length;
      }
      const totalItems = total || torrents.length;
      const totalPages = Math.ceil(totalItems / pageSize);
      return {
        torrents,
        currentPage: pageParam,
        totalItems,
        totalPages,
        hasNextPage: pageParam < totalPages
      };
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasNextPage) return undefined;
      return lastPage.currentPage + 1;
    },
    initialPageParam: 1,
    refetchOnMount: true, // 组件挂载时重新获取数据
    refetchOnWindowFocus: false, // 窗口获取焦点时不重新获取数据
    staleTime: 3 * 60 * 1000, // 3分钟缓存
  });
  
  // 获取种子详情
  const useSeedDetail = (id: number) => useQuery({
    queryKey: ["seedDetail", id],
    queryFn: async () => {
      if (!id) return null;
      
      const response = await seedApi.getSeedDetail(id).promise;
      const res = response.data;
      
      // 从API返回数据构建SeedDetail对象
      const seedDetail: SeedDetail = {
        torrentId: res.torrentId,
        name: res.torrentName,
        description: res.torrentDescription,
        imgUrl: res?.imgUrl,
        publisherId: res.uploaderId,
        publisherName: res.uploaderName,
        publisherLevel: res?.publisherLevel,
        publisherAvatar: res?.publisherAvatar,
        size: res.torrentSize,
        publishTime: res.uploadTime?.join("-"),
        downloadCount: res.downloadCount,
        status: res.torrentStatus,
        price: res.originPrice,
        downloadLimit: res.downloadLimit,
        score: res.score,
        scoreCount: res.markingCount,
        categoryId: res.categoryId,
        categoryName: res.categoryName || getCategoryNameById(res.categoryId || "0"),
        tags: res.tagIds
          ? res.tagIds.map((id: string) => getTagNameById(id))
          : res.tagNames || [],
      };
      
      return seedDetail;
    },
    enabled: !!id, // 只有当id存在时才执行查询
    staleTime: 5 * 60 * 1000, // 5分钟缓存
  });
  
  // 评分种子
  const rateSeedMutation = useMutation({
    mutationFn: async ({ seedId, rating }: { seedId: number; rating: number }) => {
      const response = await seedApi.rateSeed(seedId, rating).promise;
      return response;
    },
    onSuccess: (data, variables) => {
      // 评分成功后，使种子详情缓存失效，以便下次获取时重新请求最新数据
      queryClient.invalidateQueries({ queryKey: ["seedDetail", variables.seedId] });
    },
  });
  
  // 获取磁力链接
  const useMagnetLink = (seedId: number | undefined) => useQuery({
    queryKey: ["magnetLink", seedId],
    queryFn: async () => {
      if (!seedId) return "";
      
      try {
        const response = await seedApi.getMagnetLink(seedId).promise;
        if (response && response.data) {
          return response.data.magnetUrl || "";
        }
        return "";
      } catch (error) {
        console.error("获取磁力链接失败:", error);
        return "";
      }
    },
    enabled: !!seedId, // 只有当seedId存在时才执行查询
    staleTime: 30 * 60 * 1000, // 30分钟缓存
  });
  
  // 发布种子
  const publishSeedMutation = useMutation({
    mutationFn: async ({ file, data }: { file: File; data: publishSeedData }) => {
      return seedApi.publishSeed(file, data);
    },
    onSuccess: () => {
      // 发布成功后，使种子列表和推荐种子缓存失效 (包括无限滚动版本)
      queryClient.invalidateQueries({ queryKey: ["seedList"] });
      queryClient.invalidateQueries({ queryKey: ["seedListInfinite"] });
      queryClient.invalidateQueries({ queryKey: ["recommendSeeds"] });
      queryClient.invalidateQueries({ queryKey: ["recommendSeedsInfinite"] });
      queryClient.invalidateQueries({ queryKey: ["seedSearchInfinite"] });
    },
  });
  
  return {
    useRecommendSeeds,
    useSeedSearch,
    useSeedList,
    useSeedDetail,
    useMagnetLink,
    rateSeedMutation,
    publishSeedMutation,
  };
}
