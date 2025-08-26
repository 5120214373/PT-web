import {Comment} from "./comment";
export interface SeedDetail{
    torrentId: number;
    torrentName: string;
    torrentDescription: string;
    imgUrl?: string;

    uploaderId?: number;
    uploaderName?: string;
    uploaderLevel?: string;
    uploaderAvatar?: string;

    torrentSize?: string;
    uploadTime?: number[];
    uploadTimeStr?: string; // 发布时间字符串格式
    downloadCount?: number;
    torrentStatus?: string;
    originPrice?: number;
    downloadLimit?: number;

    score?: number;           // 评分
    markingCount?: number;      // 评分数量
    tagNames?: string[];

    comments?: Comment[];
}
export interface publishSeedData {
    name: string;            // 种子标题
    description: string;     // 种子描述
    imgUrl?: string;         // 种子图片URL
    tags?: string[];         // 标签列表
    price?: number;         // 种子价格
    category?: string;        // 种子分类
    fileType?: string;       // 文件类型
}
// 列表页使用的种子简要信息
export interface SeedListItem {
    id: number;               // 种子ID
    name: string;            // 种子名称
    description?: string;    // 种子描述
    size: number | string;    // 大小
    // category: string;         // 分类
    tags?: string[];        // 标签列表
    price: number;            // 价格
    status: string;           // 状态
    downloadCount?: number;   // 下载次数
    // score?: number;           // 评分
}

export interface getSeedListParams {
    torrentId: number;          // 种子ID//
    torrentName: string;       // 种子名称//
    torrentDescription: string; // 种子描述//
    torrentSize: number;       // 种子大小//
    uploadTime: string[];      // 上传时间
    downloadCount: number;     // 下载次数//
    status: string | null;     // 种子状态//
    tags: string[] | null;     // 标签列表//
    originPrice: number;       // 原价//
    downloadLimit: number;     // 下载限制
    score?: number;          // 评分
}