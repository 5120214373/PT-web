// store/seedListStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Category } from '@/types/constant';

interface SeedListState {
  // 搜索和筛选状态
  searchTerm: string;
  currentCategory: Category;
  selectedTags: string[];
  totalCount: number;
  
  // 滚动位置
  scrollPosition: number;
  
  // 更新方法
  setSearchTerm: (term: string) => void;
  setCurrentCategory: (category: Category) => void;
  setSelectedTags: (tags: string[]) => void;
  setTotalCount: (count: number) => void;
  setScrollPosition: (position: number) => void;
  
  // 重置所有状态
  resetAll: () => void;
  
  // 切换标签选择状态，返回是否成功
  toggleTag: (tag: string) => boolean;
}

// 初始状态
const initialState = {
  searchTerm: "",
  currentCategory: "全部" as Category,
  selectedTags: [],
  seedItems: [],
  totalCount: 0,
  scrollPosition: 0,
};

export const useSeedListStore = create<SeedListState>()(
  persist(
    (set) => ({
      ...initialState,
      setSearchTerm: (term) => set({ searchTerm: term }),
      setCurrentCategory: (category) => set({ currentCategory: category }),
      setSelectedTags: (tags) => set({ selectedTags: tags }),
      setTotalCount: (count) => set({ totalCount: count }),
      setScrollPosition: (position) => set({ scrollPosition: position }),
      resetAll: () => set(initialState),
      
      // 切换标签选择状态，返回是否成功
      toggleTag: (tag) => {
        const state = useSeedListStore.getState();
        if (state.selectedTags.includes(tag)) {
          set({ selectedTags: state.selectedTags.filter((t) => t !== tag) });
          return true;
        } else {
          if (state.selectedTags.length >= 5) {
            return false; // 达到上限，操作失败
          }
          set({ selectedTags: [...state.selectedTags, tag] });
          return true;
        }
      },
    }),
    {
      name: 'seed-list-storage',
      partialize: (state) => ({
        searchTerm: state.searchTerm,
        currentCategory: state.currentCategory,
        selectedTags: state.selectedTags,
        scrollPosition: state.scrollPosition,
      }),
    }
  )
);
