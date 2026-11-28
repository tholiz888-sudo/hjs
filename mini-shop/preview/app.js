const container = document.querySelector('#view');
const nav = document.querySelector('#nav');
const notice = document.querySelector('#notice');
let page;
let noticeTimeout;
let state;
let onPageReady = false;

window.Page = config => {
  page = config;
  state = page.data;
  page.setData = patch => {
    Object.assign(state, patch);
    if (onPageReady) render();
  };
};

window.wx = {
  getStorageSync: key => JSON.parse(localStorage.getItem(key)),
  setStorageSync: (key, value) => localStorage.setItem(key, JSON.stringify(value)),
  pageScrollTo: () => window.scrollTo(0, 0),
  showToast: ({ title }) => {
    notice.textContent = title;
    notice.hidden = false;
    clearTimeout(noticeTimeout);
    noticeTimeout = setTimeout(() => { notice.hidden = true; }, 2200);
  },
  showModal: ({ title, content, success }) => success({ confirm: window.confirm(title + '\n' + content) })
};

const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function cards(items) {
  return '<div class="grid">' + items.map(item => `
    <article class="card">
      <button class="art ${item.tone}" data-action="viewProduct" data-id="${item.id}" aria-label="${item.name}">${item.icon}</button>
      <div class="info">
        <h3>${item.name}</h3><small>${item.spec} · ${item.stock ? '库存 ' + item.stock : '已售罄'}</small>
        <div class="row"><span class="price">¥${item.price}</span>
          <button class="add" aria-label="加入购物车 ${item.name}" data-action="changeQuantity" data-id="${item.id}" data-delta="1" ${item.stock ? '' : 'disabled'}>＋</button>
        </div>
      </div>
    </article>`).join('') + '</div>';
}

const lines = items => items.map(item =>
  `<div class="row line"><span>${item.name}</span><span>× ${item.quantity}</span></div>`).join('');

function renderView() {
  switch (state.view) {
    case 'home':
      return `<section class="hero"><span class="hero-art" aria-hidden="true">🏮</span><div>
        <h1>给日子添点喜气</h1><p>节庆装饰 · 礼品包装 · 家居日用</p>
        <button data-action="browse">逛逛商品 →</button></div></section>
        <div class="categories">${state.categories.map(category => `<button data-action="browse" data-name="${category.name}"><span>${category.icon}</span>${category.name}</button>`).join('')}</div>
        <div class="row"><h2>店内好物</h2><button class="link" data-action="browse">全部商品 ›</button></div>
        ${cards(state.products)}`;
    case 'catalog':
      return `<h2>商品分类</h2>
        <input id="search" type="text" enterkeyhint="search" aria-label="搜索商品" placeholder="搜索商品名称、分类或规格" value="${escape(state.query)}">
        <div class="chips">${state.categories.map(category => `<button class="chip ${category.name === state.category ? 'active' : ''}" data-action="chooseCategory" data-name="${category.name}">${category.name}</button>`).join('')}</div>
        <div class="row"><small>${state.results.length} 件商品</small><div class="chips">${state.sorts.map(sort => `<button class="chip ${state.sort === sort.id ? 'active' : ''}" data-action="chooseSort" data-id="${sort.id}">${sort.name}</button>`).join('')}</div></div>
        ${state.results.length ? cards(state.results) : '<p class="empty">没有找到符合条件的商品</p>'}`;
    case 'detail': {
      const item = state.detail;
      return `<button class="link" data-action="backToTab">‹ 返回商品</button>
        <div class="art detail ${item.tone}">${item.icon}</div>
        <section class="panel"><small>${item.category} · ${item.spec} · 库存 ${item.stock}</small>
        <h2>${item.name}</h2><span class="price">¥${item.price}</span><p>${item.description}</p><div class="row">
        <button class="secondary" data-action="openCart">购物车（${state.count}）</button>
        <button class="primary" data-action="changeQuantity" data-id="${item.id}" data-delta="1" ${item.stock ? '' : 'disabled'}>加入购物车</button></div></section>`;
    }
    case 'cart':
      return '<h2>购物车</h2>' + (state.count ? state.cartItems.map(item => `<section class="panel row"><div><h3>${item.name}</h3><span class="price">¥${item.price}</span></div><div class="row">
        <button class="add" aria-label="减少一件" data-action="changeQuantity" data-id="${item.id}" data-delta="-1">−</button>${item.quantity}
        <button class="add" aria-label="增加一件" data-action="changeQuantity" data-id="${item.id}" data-delta="1">＋</button></div></section>`).join('') +
        `<section class="panel row"><span>共 ${state.count} 件　<strong class="price">¥${state.total}</strong></span><button class="primary" data-action="checkout">模拟下单</button></section>`
        : '<div class="empty"><p>购物车还是空的</p><button class="secondary" data-action="browse">去挑选商品</button></div>');
    case 'checkout':
      return `<button class="link" data-action="openCart">‹ 返回购物车</button><h2>确认订单</h2>
        <form class="panel" id="checkout"><h3>收货信息</h3><small>演示订单，请使用测试信息。</small>
          <label>收货人<input data-field="name" maxlength="30" value="${escape(state.address.name)}"></label>
          <label>手机号<input data-field="phone" inputmode="numeric" maxlength="11" value="${escape(state.address.phone)}"></label>
          <label>收货地址<textarea data-field="address" maxlength="120">${escape(state.address.address)}</textarea></label>
          ${lines(state.cartItems)}<p class="row"><small>共 ${state.count} 件，无需付款</small><strong class="price">¥${state.total}</strong></p>
          <button class="primary" type="submit">提交模拟订单</button>
        </form>`;
    case 'orders':
      return '<h2>我的订单</h2>' + (state.orders.length ? state.orders.map(order => `<section class="panel">
        <div class="row"><small>${escape(order.date)}</small><strong class="active">${escape(order.statusLabel)}</strong></div>
        ${lines(order.items.map(item => ({ name: escape(item.name), quantity: escape(item.quantity) })))}
        ${order.shipping ? `<p class="muted">收货人 ${escape(order.shipping.name)} · ${escape(order.shipping.address)}</p>` : ''}
        <div class="row"><small>共 ${escape(order.count)} 件</small><strong class="price">¥${escape(order.total)}</strong></div>
        ${order.status === 'submitted' ? `<button class="link" data-action="cancelOrder" data-id="${escape(order.id)}">取消订单</button>` : ''}
        </section>`).join('') : '<p class="empty">暂无模拟订单</p>');
  }
}

function render() {
  const input = document.activeElement;
  const selection = input.id === 'search' ? [input.selectionStart, input.selectionEnd] : null;
  container.innerHTML = renderView();
  nav.innerHTML = state.tabs.map(tab => `<button class="${tab.id === state.tab ? 'active' : ''}" data-action="switchTab" data-id="${tab.id}"><span aria-hidden="true">${tab.icon}</span>${tab.label}${tab.id === 'cart' && state.count ? '（' + state.count + '）' : ''}</button>`).join('');
  if (selection && document.querySelector('#search')) {
    const search = document.querySelector('#search');
    search.focus();
    search.setSelectionRange(...selection);
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (button) page[button.dataset.action]({ currentTarget: button });
});
container.addEventListener('input', ({ target, isComposing }) => {
  if (target.id === 'search' && !isComposing) {
    state.query = target.value;
    page.filter();
  }
  if (target.dataset.field) state.address[target.dataset.field] = target.value;
});
container.addEventListener('compositionend', ({ target }) => {
  if (target.id !== 'search') return;
  state.query = target.value;
  page.filter();
});
container.addEventListener('submit', event => {
  if (event.target.id !== 'checkout') return;
  event.preventDefault();
  page.submitOrder();
});

window.addEventListener('DOMContentLoaded', () => {
  page.onLoad();
  onPageReady = true;
  render();
});
