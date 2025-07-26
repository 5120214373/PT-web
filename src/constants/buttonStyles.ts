
// 按钮样式常量
export const BUTTON_STYLES = {
  // 标准按钮尺寸
  STANDARD: {
    padding: "px-1 py-1",
  },
  // 小型按钮尺寸
  SMALL: {
    padding: "px-2 py-1",
  },
  // 常用颜色组合
  COLORS: {
    primary: {
      bg: "bg-teal-700",
      hover: "hover:bg-teal-900",
    },
    secondary: {
      bg: "bg-teal-600",
      hover: "hover:bg-teal-700",
    },
    gray: {
      bg: "bg-gray-500",
      hover: "hover:bg-gray-600",
    },
    danger: {
      bg: "bg-red-600",
      hover: "hover:bg-red-700",
    },
  },
  THEME:{
    primary: {
      bg: "bg-gradient-to-r from-[#5E8B7E] to-[#4F7A6F]",
      hover: "hover:shadow-lg hover:from-[#4F7A6F] hover:to-[#3D685F]",
      hoverColor: "${hover:from-[#4F7A6F] hover:to-[#3D685F]}",
    },
  }
};
