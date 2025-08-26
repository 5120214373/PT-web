"use client";
import React, { useState, useEffect, useCallback, useRef } from "react";
import {Navbar} from "@/components";
import { useRouter } from "next/navigation";
import { SeedListItem } from "@/types/seed";
import { tagMap ,categoryMap,STYLES} from "@/constants";
import { Category } from '@/types/constant';
import { message } from "antd";
import { useSeed,SeedRecord } from "@/hooks/useSeed";
import { useSeedListStore } from "@/store/seedListStore";
import { WindowScroller,Masonry, CellMeasurer, CellMeasurerCache, AutoSizer, createMasonryCellPositioner, MasonryCellProps, Positioner } from "react-virtualized";
import { useQueryClient } from "@tanstack/react-query";
import { seedApi } from "@/apinew/seedApi";

const DEFAULT_WIDTH = 350; // 默认卡片宽度
const GUTTER_SIZE = 16;
const CONTAINER_PADDING = 48; // 容器左右内边距总和

export default function SeedCenter() {
  const router = useRouter();
  // 处理发布按钮点击
  const handlePublishClick = useCallback(() => {
    router.push("/home/seed/publish");
  }, [router]);
  // 点击种子名称跳转到详情页
  const handleSeedClick = useCallback((seedId: number) => {
    router.push(`/home/seed/detail/${seedId}`);
  }, [router]);

  const queryClient = useQueryClient();
  const preloadTimer = useRef<NodeJS.Timeout | null>(null);
  // 预加载种子详情
  const preloadSeedDetail = useCallback(async (seedId: number) => {
    const existingData = queryClient.getQueryData(["seedDetail", seedId]);
    if (existingData) {
      return;
    }
    try {
      await queryClient.prefetchQuery({
        queryKey: ["seedDetail", seedId],
        queryFn: async () => {
          const response = await seedApi.getSeedDetail(seedId).promise;
          return response.data;
        },
        staleTime: 5 * 60 * 1000,
      });
    } catch (error) {
      console.error(`预加载种子 ${seedId} 失败:`, error);
    }
  }, [queryClient]);
  // 处理鼠标悬停
  const handleMouseEnter = useCallback((seedId: number) => {
    if (preloadTimer.current) {
      clearTimeout(preloadTimer.current);
    }
    preloadTimer.current = setTimeout(() => {
      preloadSeedDetail(seedId);
    }, 300);
  }, [preloadSeedDetail]);
  // 处理鼠标离开
  const handleMouseLeave = useCallback(() => {
    if (preloadTimer.current) {
      clearTimeout(preloadTimer.current);
      preloadTimer.current = null;
    }
  }, []);

  // Zustand 数据获取
  const {
    searchTerm,
    currentCategory,
    selectedTags,
    totalCount,
    scrollPosition,
    setSearchTerm,
    setCurrentCategory,
    setSelectedTags,
    setTotalCount,
    setScrollPosition,
    toggleTag,
  } = useSeedListStore();

  // 分类和标签列表
  const allTags = Object.values(tagMap);
  const categories = Object.keys(categoryMap);
  // 处理标签点击
  const toggleSelection = (tag: string) => {
    const success = toggleTag(tag);
    if (!success) {
      message.warning("最多只能选择5个标签");
    }
  };
  // 处理分类点击
  const handleCategoryClick = (category: string) => {
    setCurrentCategory(category as Category);
    if (category === "全部") {
      setSelectedTags([]);
    }
  };

  // 种子列表数据
  const [seedItems, setSeedItems] = useState<SeedListItem[]>([]);
  const pageSize = 2;
  // 无限滚动与加载相关
  const loaderRef = useRef<HTMLDivElement>(null);
  const { useRecommendSeeds, useSeedSearch, useSeedList } = useSeed();
  // 推荐种子
  const {
    data: recommendedSeedsData,
    isLoading: isRecommendedLoading,
    fetchNextPage: fetchNextRecommendPage,
    hasNextPage: hasNextRecommendPage,
    isFetchingNextPage: isFetchingNextRecommendPage,
    refetch: refetchRecommendedSeeds,
    isError: isRecommendError,
  } = useRecommendSeeds(pageSize);

  // 搜索种子
  const {
    data: searchResults,
    isLoading: isSearchLoading,
    fetchNextPage: fetchNextSearchPage,
    hasNextPage: hasNextSearchPage,
    isFetchingNextPage: isFetchingNextSearchPage,
    refetch: refetchSearchResults,
  } = useSeedSearch(searchTerm, pageSize);

  // 筛选种子
  const {
    data: filteredSeedList,
    isLoading: isFilteredLoading,
    fetchNextPage: fetchNextFilteredPage,
    hasNextPage: hasNextFilteredPage,
    isFetchingNextPage: isFetchingNextFilteredPage,
    refetch: refetchFilteredSeedList,
  } = useSeedList({
    category: currentCategory,
    tags: selectedTags,
    keywords: searchTerm,
    pageSize: pageSize,
  });

  // 整合加载状态
  const isLoading = isRecommendedLoading || isSearchLoading || isFilteredLoading;
  const isFetchingNextPage = isFetchingNextRecommendPage || isFetchingNextSearchPage || isFetchingNextFilteredPage;
  const hasNextPage = hasNextRecommendPage || hasNextSearchPage || hasNextFilteredPage;
  // 加载更多数据
  const loadMoreItems = useCallback(() => {
    // 区分获取数据方式
    if (selectedTags.length === 0 && currentCategory === "全部" && !searchTerm) {
      fetchNextRecommendPage();
    } else if (searchTerm) {
      fetchNextSearchPage();
    } else {
      fetchNextFilteredPage();
    }
  }, [
    fetchNextRecommendPage,
    fetchNextSearchPage,
    fetchNextFilteredPage,
    selectedTags,
    currentCategory,
    searchTerm,
  ]);
  // 无限滚动处理
  useEffect(() => {
    const currentObserverTarget = loaderRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          loadMoreItems();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px 200px 0px" }
    );

    if (currentObserverTarget) {
      observer.observe(currentObserverTarget);
    }
    return () => {
      if (currentObserverTarget) {
        observer.unobserve(currentObserverTarget);
      }
    };
  }, [hasNextPage, isFetchingNextPage, loadMoreItems]);
  // 格式化种子数据
  function mapList(list: SeedRecord[]): SeedListItem[] {
    return list.map((item) => ({
      id: item.torrentId,
      name: item.torrentName,
      description: item.torrentDescription,
      tags: item.tagNames || item.tags || [],
      size: item.torrentSize,
      price: item.originPrice,
      status: item.torrentStatus ? item.torrentStatus : "normal",
      downloadCount: item.downloadCount || 0,
      //  score: item.score,
      //   downloadLimit: item.downloadLimit || 0,
      //   uploadTime: item.uploadTime || [],
    }));
  }
  // 更新为推荐种子
  useEffect(() => {
    if (currentCategory === "全部"&&recommendedSeedsData && recommendedSeedsData.pages.length > 0) {
      const allSeeds = recommendedSeedsData.pages.flatMap(page => page.seeds || []);      
      setSeedItems(mapList(allSeeds));
      // 更新为最新的总数
      const lastPage = recommendedSeedsData.pages[recommendedSeedsData.pages.length - 1];
      setTotalCount(lastPage.totalItems || 0);
    } else if (currentCategory === "全部"&&!isRecommendedLoading && (!recommendedSeedsData || recommendedSeedsData.pages.length === 0)) {
        refetchRecommendedSeeds();
    }
  }, [
    recommendedSeedsData,
    isRecommendedLoading,
    refetchRecommendedSeeds,
    currentCategory,
    setTotalCount,
  ]);
  // 更新为搜索结果
  useEffect(() => {
    if (searchTerm && searchResults && searchResults.pages.length > 0) {
      const allSearchResults = searchResults.pages.flatMap(page => page.seeds || []);
      setSeedItems(mapList(allSearchResults));
      // 更新为最新的总数
      const lastPage = searchResults.pages[searchResults.pages.length - 1];
      setTotalCount(lastPage.totalItems || 0);
    }
  }, [searchTerm, searchResults, setTotalCount]);
  // 更新为分类和标签筛选结果
  useEffect(() => {
    if (filteredSeedList && filteredSeedList.pages.length > 0 && 
       (selectedTags.length > 0 || currentCategory !== "全部")) {
      const allFilteredSeeds = filteredSeedList.pages.flatMap(page => page.torrents || []);
      setSeedItems(mapList(allFilteredSeeds));
      // 更新为最新的总数
      const lastPage = filteredSeedList.pages[filteredSeedList.pages.length - 1];
      setTotalCount(lastPage.totalItems || 0);
    }
  }, [filteredSeedList, selectedTags, currentCategory, setTotalCount]);

  // 滚动容器引用
  const containerRef = useRef<HTMLDivElement>(null);
  // 保存滚动位置
  const saveScrollPosition = useCallback(() => {
    if (containerRef.current) {
      setScrollPosition(containerRef.current.scrollTop);
    }
  }, [setScrollPosition]);
  // 恢复滚动位置
  useEffect(() => {
    if (containerRef.current && scrollPosition > 0) {
      containerRef.current.scrollTop = scrollPosition;
    }
  }, [scrollPosition]);
  // 监听滚动事件并保存位置
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    const handleScroll = () => {
      saveScrollPosition();
    };
    
    container.addEventListener('scroll', handleScroll);
    return () => {
      container.removeEventListener('scroll', handleScroll);
      saveScrollPosition();
    };
  }, [saveScrollPosition]);
  

 // 缓存每个卡片的高度，避免重复计算
  const cache = useRef(
    new CellMeasurerCache({
      defaultHeight: 320,
      fixedWidth: false, // 改为false以支持响应式宽度
    })
  );

  // 计算每个卡片的位置
  const cellPositioner = useRef<Positioner | null>(null);
  // 当前列数和卡片宽度
  const currentColumns = useRef<number>(0);
  const currentCardWidth = useRef<number>(0);
  // 动态计算列数和卡片宽度
  const calculateLayout = useCallback((containerWidth: number) => {
    const availableWidth = containerWidth - CONTAINER_PADDING;
    if (availableWidth < 600) {
      return {
        columnCount: 1,
        cardWidth: availableWidth
      };
    }else if(availableWidth<1200){
      return {
        columnCount: 2,
        cardWidth: Math.floor(availableWidth/2)
      };
    }
    return {
      columnCount: 3,
      cardWidth: Math.floor(availableWidth/3)
    };
  }, []);

  const initCellPositioner = useCallback(
    (width: number) => {
      const layout = calculateLayout(width);
      currentColumns.current = layout.columnCount;
      currentCardWidth.current = layout.cardWidth;
      
      cellPositioner.current = createMasonryCellPositioner({
        cellMeasurerCache: cache.current,
        columnCount: layout.columnCount,
        columnWidth: layout.cardWidth,
        spacer: GUTTER_SIZE,
      });
    },
    [calculateLayout]
  );

    // 渲染每个卡片
  const cellRenderer = useCallback((props: MasonryCellProps) => {
    const { index, key, parent, style } = props;
    const item = seedItems[index];
    return (
      <CellMeasurer
        cache={cache.current}
        index={index}
        key={key}
        parent={parent}
      >
        <div
          key={item.id}
          style={{ 
            ...style, 
            width: currentCardWidth.current || DEFAULT_WIDTH, 
            marginBottom: GUTTER_SIZE 
          }}
          className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-md hover:border-teal-300 transition-all transform hover:-translate-y-1 cursor-pointer"
          onMouseEnter={() => handleMouseEnter(item.id)}
          onMouseLeave={handleMouseLeave}
          onClick={() => handleSeedClick(item.id)}
        >
          <div className="p-4">
            <div className="flex justify-between items-start mb-2">
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium ${
                  item.status === "normal"
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {item.status}
              </span>
            </div>

            <h3 className="font-semibold text-gray-800 text-lg mb-2 line-clamp-2 hover:text-teal-600 transition-colors">
              {item.name}
            </h3>

            {item.description && (
              <p className="text-sm text-gray-500 mb-3">{item.description}</p>
            )}

            {item.tags && item.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-3">
                {item.tags.slice(0, 3).map((tag, index) => (
                  <span
                    key={index}
                    className="inline-block px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded"
                  >
                    {tag}
                  </span>
                ))}
                {item.tags.length > 3 && (
                  <span className="inline-block px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                    +{item.tags.length - 3}
                  </span>
                )}
              </div>
            )}

            <div className="flex justify-between items-center text-sm mt-4">
              <div className="flex items-center text-gray-600">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 mr-1"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 16l2.879-2.879m0 0a3 3 0 104.243-4.242 3 3 0 00-4.243 4.242zM21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                {item.size}
              </div>
              <div
                className={`font-medium ${
                  item.price > 0 ? "text-amber-600" : "text-green-600"
                }`}
              >
                {item.price > 0 ? `${item.price} 积分` : "免费"}
              </div>
            </div>
          </div>
          <div className="bg-gray-50 px-4 py-3 flex justify-between items-center border-t">
            <div className="flex items-center">
              {item.downloadCount !== undefined && (
                <span className="text-xs text-gray-500 mr-3 flex items-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-3 w-3 mr-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10"
                    />
                  </svg>
                  {item.downloadCount}
                </span>
              )}
            </div>
          </div>
        </div>
      </CellMeasurer>
    );
  }, [seedItems, handleSeedClick, handleMouseEnter, handleMouseLeave]);

  // 组件卸载时清理预加载定时器
  useEffect(() => {
    return () => {
      if (preloadTimer.current) {
        clearTimeout(preloadTimer.current);
      }
    };
  }, []);
  
  return (
    <Navbar name="种子中心">
      <div ref={containerRef} className="bg-white rounded-lg shadow p-6 h-full overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-teal-700">种子搜索</h1>
          <button
            onClick={handlePublishClick}
            className={`${STYLES.THEME.primary.bg} cursor-pointer text-white rounded-lg shadow-md ${STYLES.THEME.primary.hover} transition-all duration-300 px-4 py-2 `}
          >
            发布种子
          </button>
        </div>
        {/* 分类 */}
        <div className="flex flex-wrap gap-2 mb-6 border-b pb-4">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => handleCategoryClick(category)}
              className={`px-4 py-2 rounded transition-colors cursor-pointer ${
                currentCategory === category
                  ? `${STYLES.THEME.primary.bg1_bg} text-white`
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
        {/* 标签 */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-4 text-teal-700">
            请选择标签
            <span className="text-sm font-normal text-gray-500">
              (最多选择5个)
            </span>
          </h2>
          <div className="w-full">
            <div className="w-full">
              <div className="flex flex-wrap gap-2">
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => toggleSelection(tag)}
                    className={`px-3 py-1 rounded text-sm cursor-pointer ${
                      selectedTags.includes(tag)
                        ? `${STYLES.THEME.primary.bg1_bg} text-white`
                        : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
              <div className="mt-4 text-xs text-gray-500">
                已选择 {selectedTags.length} 个标签
              </div>
            </div>
          </div>
        </div>
        {/* 搜索框 */}
        <div className="mb-6">
          <div className="flex gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                const value = e.target.value;
                setSearchTerm(value);
              }}
              className="flex-1 p-2 border border-gray-300 rounded focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
              placeholder="输入关键词搜索..."
            />
          </div>
        </div>
        {/* 种子列表卡片视图 */}
        <div className="mb-2 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-teal-700">
            {selectedTags.length === 0 &&
            currentCategory === "全部" &&
            !searchTerm
              ? "推荐种子"
              : "种子列表"}
            {totalCount > 0 && (
              <span className="text-sm font-normal">
                （共 {totalCount} 个）
              </span>
            )}
          </h2>
        </div>
        {isLoading ? (
          <div className="py-20 flex flex-col justify-center items-center">
            <svg
              className="animate-spin h-10 w-10 text-teal-600 mb-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            <p className="text-gray-500">正在加载种子数据...</p>
          </div>
        ) : seedItems.length === 0 ? (
          <div className="py-20 flex flex-col justify-center items-center bg-gray-50 rounded-lg">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-16 w-16 text-gray-300 mb-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M20 12H4M12 4v16m8-8a8 8 0 11-16 0 8 8 0 0116 0z"
              />
            </svg>
            <p className="text-gray-500 mb-2">暂无种子数据</p>
            <p className="text-gray-400 text-sm mb-4">
              请尝试调整筛选条件或发布一个新种子
            </p>

            {/* 添加重试按钮 */}
            {(isRecommendError || seedItems.length === 0) && (
              <button
                onClick={() => {
                  if (selectedTags.length === 0 && currentCategory === "全部" && !searchTerm) {
                    refetchRecommendedSeeds();
                  } else if (searchTerm) {
                    refetchSearchResults();
                  } else {
                    refetchFilteredSeedList();
                  }
                }}
                className="px-4 py-2 bg-teal-600 text-white rounded hover:bg-teal-700 transition-colors"
              >
                重新加载
              </button>
            )}
          </div>
        ) : (
          <WindowScroller>
            {({ height, isScrolling, scrollTop }) => (
              <div style={{ minHeight: "600px" }}>
                <AutoSizer disableHeight>
                  {({ width }) => {
                    // 计算布局
                    const requiredLayout = calculateLayout(width);

                    // 检查是否需要重新初始化布局
                    const needsReinit =
                      !cellPositioner.current ||
                      currentColumns.current !== requiredLayout.columnCount ||
                      currentCardWidth.current !== requiredLayout.cardWidth;
                    if (needsReinit) {
                      initCellPositioner(width);
                      cache.current.clearAll();
                    }

                    return (
                      <Masonry
                        autoHeight
                        cellCount={seedItems.length}
                        cellMeasurerCache={cache.current}
                        cellPositioner={cellPositioner.current!}
                        cellRenderer={cellRenderer}
                        height={height}
                        width={width}
                        isScrolling={isScrolling}
                        scrollTop={scrollTop}
                        overscanByPixels={200}
                        style={{ willChange: "transform" }}
                      />
                    );
                  }}
                </AutoSizer>
              </div>
            )}
          </WindowScroller>
        )}
        <div
          ref={loaderRef}
          className="mt-8 py-8 text-center border-t border-gray-200"
        >
          已经加载到底啦
        </div>
      </div>
    </Navbar>
  );
}