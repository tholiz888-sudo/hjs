# 喜日百货微信小程序

在微信开发者工具中导入 `mini-shop` 目录，使用测试号模式或填写自己的小程序 AppID，然后点击「编译」。本项目使用原生 WXML、WXSS 和 JavaScript，无需安装 npm 依赖。

- 首页展示示例商品，分类页支持按分类浏览、关键词搜索、按价格和销量排序。
- 点击商品查看详情，也可以从商品卡片快速加购。购物车支持修改数量、移除商品和金额计算。
- 点击「模拟下单」填写测试收货信息，提交后可在「订单」页查看或取消。提交会扣减本机演示库存，取消会恢复。购物车、订单和收货信息保存在当前设备的小程序缓存，清除缓存后会重置。请使用测试信息。
- 商品、价格、规格和初始演示库存是演示数据，可在 `pages/shop/index.js` 修改。正式营业所需的商品管理、库存、真实订单、物流和微信支付尚未接入。

浏览器体验版从仓库根目录运行 `node mini-shop/preview/server.cjs`，默认监听 3100 端口。要生成可直接打开的单文件版本，运行 `node mini-shop/preview/server.cjs --html > preview.html`。体验版复用小程序的商品、库存及订单逻辑，数据保存在当前浏览器。

## Render 静态站点

从此仓库的部署分支创建 Static Site，Root Directory 填 `mini-shop`，
Build Command 填 `mkdir -p dist && node preview/server.cjs --html > dist/index.html`，
Publish Directory 填 `dist`。也可创建 Blueprint 并选择 `mini-shop/render.yaml`。
构建生成独立的 HTML 文件。订单和库存保存在访问者的浏览器中。
