// 种子标签ID映射表
export const tagMap: Record<string, string> = {
  "1": "喜剧",
  "2": "悬疑",
  "3": "爱情",
  "4": "动作",
  "5": "科幻",
  "6": "国产",
  "7": "欧美",
  "8": "日韩",
  "9": "港台",
  "10": "现场版",
  "11": "比赛",
  "12": "访谈",
  "13": "教学",
  "14": "流行",
  "15": "复古",
  "16": "电子",
  "17": "独立",
  "18": "自然",
  "19": "历史",
  "20": "科技",
  "21": "文化",
  "22": "角色扮演",
  "23": "竞技",
  "24": "开放世界",
  "25": "怀旧",
  "26": "新作",
  "27": "经典",
  "28": "连载中",
  "29": "完结"
};

// 根据标签ID获取标签名称
export function getTagNameById(id: string): string {
  return tagMap[id] || "未知标签";
}

export function getTagIdByName(name: string): number | undefined {
  if(name.match(/^\d+$/)) return Number(name);
  for (const [id, tagName] of Object.entries(tagMap)) {
    if (tagName === name) {
      return  Number(id);
    }
  }
  return undefined;
}

// 根据标签名称获取标签ID数组
export function getTagIdsByNames(names: string[]): number[] {
  if(!names|| names.length===0) return [] 
  return names.map(name => getTagIdByName(name)).filter(id => id !== undefined);
}