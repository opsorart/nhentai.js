# nhentai 连续阅读

一个 Tampermonkey 用户脚本，为 nhentai.net 添加上下滚动的连续阅读模式。

## 安装

1. 安装 [Tampermonkey](https://www.tampermonkey.net/) 浏览器扩展
2. 新建脚本，将 `nh.js` 的内容粘贴进去，保存

## 使用

打开任意 nhentai gallery 预览页（`nhentai.net/g/xxxxx/`），页面按钮区会出现粉色"连续阅读"按钮，点击即可进入阅读模式。

| 操作 | 说明 |
|------|------|
| 滚轮 / 拖动 | 上下翻页 |
| ↑ ↓ / PageUp PageDown | 键盘滚动 |
| Home / End | 跳到首页 / 末页 |
| Escape | 退出阅读 |
| 左下角滑块 | 调整图片宽度（400–1600px）|

## 实现思路

### 图片 URL 推导

nhentai 预览页会加载所有缩略图，其 URL 格式为：

```
https://t4.nhentai.net/galleries/{media_id}/{page}t.webp
```

原图 URL 的规律是：
- 域名 `t*.nhentai.net` → `i.nhentai.net`
- 文件名 `1t.webp` → `1.webp`（去掉 `t` 后缀）

因此无需调用任何 API，直接从已加载的缩略图 DOM 提取并转换即可得到所有原图地址。

### 阅读器实现

点击按钮后，在当前页面上叠加一个 `position: fixed` 的全屏覆盖层（`#nh-overlay`），将所有图片按顺序垂直排列其中。覆盖层自身负责滚动，不影响底层页面。

使用 `IntersectionObserver` 监听每张图片的可见状态，实时更新右上角的页码指示器。图片全部设置 `loading="lazy"`，仅在滚动到视口附近时才加载，避免一次性请求所有图片。

### 按钮注入

nhentai 预览页是动态渲染的，`DOMContentLoaded` 时目标元素可能尚未存在。使用 `MutationObserver` 持续监听 DOM 变化，一旦按钮容器（`#actions`）出现即注入按钮，并通过 `id` 检查防止重复注入。
