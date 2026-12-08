// 与 Pudding 主仓 packages/ui/src/brand/ 的产品图标同源。
// 品牌资产或行为升级时，从主仓库同步本文件，不在官网单独改。
import avatar from "./avatar.webp";

type IconProps = { className?: string };

/** 桑多涅 Q 版产品图标，宽 256px。 */
export function BrandIcon({ className }: IconProps) {
  return (
    <img
      src={avatar}
      alt=""
      draggable={false}
      className={className ? `app-brand-icon ${className}` : "app-brand-icon"}
    />
  );
}
