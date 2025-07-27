// 按钮样式常量
export const STYLES = {
  // 标准按钮尺寸
  STANDARD: {
    padding: "px-1 py-1",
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
  },
  THEME:{
    primary: {
      // 注意：所有不完整名字颜色需要使用普通变量在tailwindcss率先加载一下才能加载出来，不然会无法解析
      // bg-${STYLES.THEME.primary.navbar_line}无法解析
      // bg-[#FFD700] 预先使用
      //下面这种叫做 不完整名字颜色
      // 浅粉色  [#F7B2C6]
      // 浅黄色  [#FFD700]
      // 浅绿到深绿  [#5E8B7E] [#4F7A6F]  可直接加载
      bg: "bg-gradient-to-r from-[#5E8B7E] to-[#4F7A6F]",
      hover: "hover:shadow-lg hover:from-[#4F7A6F] hover:to-[#3D685F]",
      bgColor: "from-[#5E8B7E] to-[#4F7A6F]",
      hoverColor: "hover:from-[#4F7A6F] hover:to-[#3D685F]",
      // 浅绿色
      bg1: "[#5E8B7E]",
      bg1_bg: "bg-[#5E8B7E]",
      bg1_border: "border-[#5E8B7E]",
      bg1_text: "text-[#5E8B7E]",
      // 深绿色
      bg2_bg: "hover:bg-[#4F7A6F]",
      bg2: "[#4F7A6F]",

      //浅灰绿色和hover颜色
      unselected: "[#F1F4F3]",
      unselected_bg: "bg-[#F1F4F3]",
      unselectedHover: "[#E0E5E3]",
      unselectedHover_bg: "bg-[#E0E5E3]",
      unselectedHover_border: "border-[#E0E5E3]",
      
      // 导航栏装饰条 浅黄色
      navbar_line_text:"text-[#FFD700]",
      navbar_line_bg:"bg-[#FFD700]",

      // 主内容边框色 浅灰白色
      main_border_bg: "bg-[#F6F9F8]",
      main_border_from: "from-[#F6F9F8]",
      // 输入字体色
      input_text: "text-[#3D4D49]",
    },
  }
};
