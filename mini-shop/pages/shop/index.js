const categories = [
  { name: '全场', icon: '🛍️' },
  { name: '节庆装饰', icon: '🏮' },
  { name: '礼品包装', icon: '🎁' },
  { name: '家居日用', icon: '🍵' }
];
const products = [
  { id: 1, stock: 18, name: '红绒中式挂灯笼', category: '节庆装饰', price: 26, sales: 82, icon: '🏮', tone: 'peach', spec: '一对装', description: '红绒灯笼搭配金色流苏，适合门厅和节庆布置。' },
  { id: 2, stock: 24, name: '如意手提礼盒', category: '礼品包装', price: 18, sales: 53, icon: '🎁', tone: 'gold', spec: '3 个装', description: '带提绳的纸质礼盒，适合包装点心和小礼物。' },
  { id: 3, stock: 36, name: '新春窗花贴纸', category: '节庆装饰', price: 9, sales: 125, icon: '🧧', tone: 'rose', spec: '6 张装', description: '不同花样的新春窗花，可用于玻璃窗和柜门。' },
  { id: 4, stock: 12, name: '青釉陶瓷茶杯', category: '家居日用', price: 32, sales: 28, icon: '🍵', tone: 'sage', spec: '200 毫升', description: '圆口陶瓷茶杯，青釉色，适合日常喝茶。' },
  { id: 5, stock: 16, name: '金色礼品装饰丝带', category: '礼品包装', price: 12, sales: 37, icon: '🎀', tone: 'peach', spec: '一卷 5 米', description: '可用于礼盒扎花、手工制作和桌面布置。' },
  { id: 6, stock: 10, name: '棉麻桌面收纳篮', category: '家居日用', price: 29, sales: 42, icon: '🧺', tone: 'gold', spec: '小号', description: '棉麻材质，适合收纳钥匙、遥控器和日常小物。' }
];
const tabs = [
  { id: 'home', label: '首页', icon: '⌂' },
  { id: 'catalog', label: '分类', icon: '▦' },
  { id: 'cart', label: '购物车', icon: '🛒' },
  { id: 'orders', label: '订单', icon: '▤' }
];
const sorts = [{ id: 'default', name: '综合' }, { id: 'sales', name: '销量' }, { id: 'price', name: '价格 ↑' }];
const orderLabels = { submitted: '已提交（模拟）', cancelled: '已取消' };
const emptyAddress = { name: '', phone: '', address: '' };
const storageKey = 'xiri-shop-v1';

Page({
  data: {
    categories, products, tabs, sorts, view: 'home', tab: 'home', category: '全场',
    query: '', sort: 'default', results: products, detail: null, cart: {},
    cartItems: [], count: 0, total: 0, orders: [], address: { ...emptyAddress }, submitting: false
  },
  onLoad() {
    let saved = {};
    try {
      saved = wx.getStorageSync(storageKey) || {};
    } catch {
      wx.showToast({ title: '无法读取本地商城数据', icon: 'none' });
    }
    this.updateCart(saved.cart || {}, Array.isArray(saved.orders) ? saved.orders : []);
  },
  show(view) {
    this.setData({ view, tab: view });
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
  },
  switchTab(event) {
    this.show(event.currentTarget.dataset.id);
  },
  browse(event) {
    this.setData({ category: event.currentTarget.dataset.name || '全场', query: '', sort: 'default' });
    this.filter();
    this.show('catalog');
  },
  chooseCategory(event) {
    this.setData({ category: event.currentTarget.dataset.name });
    this.filter();
  },
  search(event) {
    this.setData({ query: event.detail.value });
    this.filter();
  },
  chooseSort(event) {
    this.setData({ sort: event.currentTarget.dataset.id });
    this.filter();
  },
  filter() {
    const { category, query, sort } = this.data;
    const keyword = query.trim().toLowerCase();
    const results = this.data.products.filter(item =>
      (category === '全场' || item.category === category) &&
      `${item.name} ${item.category} ${item.spec}`.toLowerCase().includes(keyword)
    );
    if (sort === 'sales') results.sort((a, b) => b.sales - a.sales);
    if (sort === 'price') results.sort((a, b) => a.price - b.price);
    this.setData({ results });
  },
  viewProduct(event) {
    const detail = this.data.products.find(item => item.id === Number(event.currentTarget.dataset.id));
    if (!detail) return;
    this.setData({ detail, view: 'detail' });
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
  },
  backToTab() {
    this.show(this.data.tab);
  },
  openCart() {
    this.show('cart');
  },
  changeQuantity(event) {
    const id = Number(event.currentTarget.dataset.id);
    const delta = Number(event.currentTarget.dataset.delta);
    const product = this.data.products.find(item => item.id === id);
    if (!product || ![-1, 1].includes(delta)) return;
    const cart = { ...this.data.cart };
    if (delta > 0 && (cart[id] || 0) >= product.stock) {
      wx.showToast({ title: '已达到可用库存', icon: 'none' });
      return;
    }
    cart[id] = (cart[id] || 0) + delta;
    if (cart[id] <= 0) delete cart[id];
    if (this.save(cart, this.data.orders) && delta > 0 && this.data.view !== 'cart') {
      wx.showToast({ title: '已加入购物车', icon: 'none' });
    }
  },
  updateCart(cart, orders) {
    const sold = {};
    const displayedOrders = orders.map(order => {
      const status = order.status || 'submitted';
      if (status === 'submitted') {
        for (const item of order.items) sold[item.id] = (sold[item.id] || 0) + item.quantity;
      }
      return { ...order, status, statusLabel: orderLabels[status] };
    });
    const availableProducts = products.map(item => ({
      ...item, stock: Math.max(0, item.stock - (sold[item.id] || 0))
    }));
    const cartItems = availableProducts.filter(item => cart[item.id] > 0)
      .map(item => ({ ...item, quantity: cart[item.id] }));
    const count = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const detail = availableProducts.find(item => item.id === this.data.detail?.id) || null;
    this.setData({ cart, cartItems, count, total, orders: displayedOrders, products: availableProducts, detail });
    this.filter();
  },
  save(cart, orders) {
    try {
      wx.setStorageSync(storageKey, { cart, orders });
    } catch {
      wx.showToast({ title: '本地保存失败，请重试', icon: 'none' });
      return false;
    }
    this.updateCart(cart, orders);
    return true;
  },
  checkout() {
    if (!this.data.count) return;
    this.setData({ view: 'checkout' });
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
  },
  enterAddress(event) {
    const field = event.currentTarget.dataset.field;
    this.setData({ address: { ...this.data.address, [field]: event.detail.value } });
  },
  submitOrder() {
    if (this.data.submitting || !this.data.count) return;
    const { address, cartItems, count, total, orders } = this.data;
    const shipping = {
      name: address.name.trim(),
      phone: address.phone.trim(),
      address: address.address.trim()
    };
    if (!shipping.name || !/^1[3-9]\d{9}$/.test(shipping.phone) || !shipping.address) {
      wx.showToast({ title: '请填写姓名、手机号和地址', icon: 'none' });
      return;
    }
    if (cartItems.some(item => item.quantity > item.stock)) {
      wx.showToast({ title: '购物车中有商品库存不足', icon: 'none' });
      this.show('cart');
      return;
    }
    this.setData({ submitting: true });
    try {
      const now = new Date();
      const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
        .map(value => String(value).padStart(2, '0')).join('-');
      const id = orders.reduce((next, order) => Math.max(next, order.id + 1), now.getTime());
      const order = { id, date, items: cartItems, total, count, shipping, status: 'submitted' };
      if (this.save({}, [order, ...orders])) {
        this.setData({ address: { ...emptyAddress } });
        this.show('orders');
      }
    } finally {
      this.setData({ submitting: false });
    }
  },
  cancelOrder(event) {
    const id = Number(event.currentTarget.dataset.id);
    wx.showModal({
      title: '取消模拟订单',
      content: '取消后，本机演示库存将恢复。',
      success: ({ confirm }) => {
        if (!confirm) return;
        const { cart, orders } = this.data;
        if (!orders.some(order => order.id === id && order.status === 'submitted')) return;
        this.save(cart, orders.map(order => order.id === id ? { ...order, status: 'cancelled' } : order));
      }
    });
  }
});
