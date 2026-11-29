// ---------- MENU DATA ----------
// Prices per size: [4 pcs, 8 pcs, 12 pcs]
const SIZES = [4, 8, 12];

const menu = [
  // Cheese series
  { id: 'cheese', name: 'Cheese', cat: 'cheese', prices: [55, 95, 135], desc: 'Golden takoyaki loaded with creamy melted cheese.', tag: 'Best Seller' },
  { id: 'veggie-cheese', name: 'Veggie Cheese', cat: 'cheese', prices: [60, 100, 140], desc: 'Cabbage, carrots and green onion with melted cheese.' },
  { id: 'corn-cheese', name: 'Corn Cheese', cat: 'cheese', prices: [60, 100, 140], desc: 'Sweet corn kernels under a blanket of cheese.' },
  { id: 'crab-corn-cheese', name: 'Crab Corn Cheese', cat: 'cheese', prices: [65, 110, 150], desc: 'Crab sticks, sweet corn and gooey cheese.' },
  { id: 'ham-cheese', name: 'Ham Cheese', cat: 'cheese', prices: [65, 110, 150], desc: 'Savory ham bits with stretchy melted cheese inside.' },
  { id: 'octo-cheese', name: 'Octo Cheese', cat: 'cheese', prices: [65, 110, 150], desc: 'Tender octopus and cheese, the classic upgraded.', tag: 'Fan Fave' },
  { id: 'bacon-cheese', name: 'Bacon Cheese', cat: 'cheese', prices: [65, 110, 150], desc: 'Crispy bacon bits topped with melted cheese.' },
  { id: 'octo-corn-cheese', name: 'Octo Corn Cheese', cat: 'cheese', prices: [70, 120, 160], desc: 'Octopus, sweet corn and cheese in every bite.' },
  { id: 'octo-veggie-cheese', name: 'Octo Veggie Cheese', cat: 'cheese', prices: [70, 120, 160], desc: 'The works: octopus, veggies and melted cheese.', tag: 'Loaded' },
  // Veggie series
  { id: 'plain-veggie', name: 'Plain Veggie', cat: 'veggie', prices: [55, 95, 135], desc: 'Cabbage and carrot filling with sauce and mayo.' },
  { id: 'crabcorn-veggie', name: 'Crabcorn Veggie', cat: 'veggie', prices: [60, 100, 140], desc: 'Crab sticks, sweet corn and fresh veggies.' },
  { id: 'octo-veggie', name: 'Octo Veggie', cat: 'veggie', prices: [60, 100, 140], desc: 'Tender octopus with veggies, Osaka-style.', tag: 'Classic' },
];

const addons = [
  { id: 'sliced-cheese', name: 'Sliced Cheese', prices: [10, 20, 30] },
  { id: 'bonito', name: 'Bonito Flakes', prices: [10, 15, 20] },
];

const peso = (n) => '₱' + n.toLocaleString();
const $ = (sel, root = document) => root.querySelector(sel);
const menuGrid = $('#menuGrid');

// Current selection on each card: id -> { size, addons:Set, qty }
const picks = {};
menu.forEach((m) => (picks[m.id] = { size: 1, addons: new Set(), qty: 1 }));

// Cart line key = flavor|size|addons
const cart = {};

function unitPrice(item, size, addonIds) {
  let p = item.prices[size];
  addonIds.forEach((a) => (p += addons.find((x) => x.id === a).prices[size]));
  return p;
}

// ---------- RENDER MENU ----------
function cardHTML(m, i) {
  const pick = picks[m.id];
  return `
    <article class="menu-card" data-id="${m.id}" style="animation-delay:${i * 40}ms">
      <div class="menu-img">
        <img src="images/menu/${m.id}.jpg" alt="${m.name} takoyaki" loading="lazy" />
        ${m.tag ? `<span class="tag">${m.tag}</span>` : ''}
        <span class="series">${m.cat === 'cheese' ? 'Cheese Series' : 'Veggie Series'}</span>
      </div>
      <div class="menu-body">
        <h3>${m.name}</h3>
        <p>${m.desc}</p>

        <div class="opt-label">Size</div>
        <div class="sizes">
          ${SIZES.map(
            (s, idx) => `
            <button type="button" class="size ${pick.size === idx ? 'on' : ''}" data-size="${idx}">
              <b>${s} pcs</b><span>${peso(m.prices[idx])}</span>
            </button>`
          ).join('')}
        </div>

        <div class="opt-label">Add-ons</div>
        <div class="addons">
          ${addons
            .map(
              (a) => `
            <label class="addon">
              <input type="checkbox" data-addon="${a.id}" ${pick.addons.has(a.id) ? 'checked' : ''} />
              <span>${a.name}</span><em>+${peso(a.prices[pick.size])}</em>
            </label>`
            )
            .join('')}
        </div>

        <div class="row">
          <div class="qty">
            <button type="button" data-q="-1" aria-label="Less">-</button>
            <span class="q">${pick.qty}</span>
            <button type="button" data-q="1" aria-label="More">+</button>
          </div>
          <button type="button" class="add-btn">Add <span class="card-total">${peso(
            unitPrice(m, pick.size, pick.addons) * pick.qty
          )}</span></button>
        </div>
      </div>
    </article>`;
}

let currentFilter = 'all';
function renderMenu(filter = currentFilter) {
  currentFilter = filter;
  const items = filter === 'all' ? menu : menu.filter((m) => m.cat === filter);
  menuGrid.innerHTML = items.map(cardHTML).join('');
}

// Re-render a single card in place (keeps the grid from flashing)
function refreshCard(card) {
  const m = menu.find((x) => x.id === card.dataset.id);
  const tmp = document.createElement('div');
  tmp.innerHTML = cardHTML(m, 0);
  const fresh = tmp.firstElementChild;
  fresh.style.animation = 'none';
  card.replaceWith(fresh);
}

document.querySelectorAll('.filter').forEach((btn) => {
  btn.addEventListener('click', () => {
    $('.filter.active').classList.remove('active');
    btn.classList.add('active');
    renderMenu(btn.dataset.filter);
  });
});

menuGrid.addEventListener('click', (e) => {
  const card = e.target.closest('.menu-card');
  if (!card) return;
  const m = menu.find((x) => x.id === card.dataset.id);
  const pick = picks[m.id];

  const sizeBtn = e.target.closest('.size');
  const qBtn = e.target.closest('[data-q]');
  const addBtn = e.target.closest('.add-btn');

  if (sizeBtn) {
    pick.size = Number(sizeBtn.dataset.size);
    refreshCard(card);
  } else if (qBtn) {
    pick.qty = Math.max(1, Math.min(20, pick.qty + Number(qBtn.dataset.q)));
    refreshCard(card);
  } else if (addBtn) {
    const ids = [...pick.addons].sort();
    const key = [m.id, pick.size, ids.join('+')].join('|');
    if (!cart[key]) cart[key] = { id: m.id, size: pick.size, addons: ids, qty: 0 };
    cart[key].qty += pick.qty;
    renderCart();
    showToast(`${pick.qty} x ${m.name} (${SIZES[pick.size]} pcs) added`);
    pick.qty = 1;
    refreshCard(card);
  }
});

menuGrid.addEventListener('change', (e) => {
  const box = e.target.closest('[data-addon]');
  if (!box) return;
  const card = box.closest('.menu-card');
  const pick = picks[card.dataset.id];
  box.checked ? pick.addons.add(box.dataset.addon) : pick.addons.delete(box.dataset.addon);
  refreshCard(card);
});

// ---------- CART ----------
function renderCart() {
  const list = $('#cartList');
  const keys = Object.keys(cart);
  let total = 0;
  let count = 0;

  list.innerHTML = keys
    .map((key) => {
      const line = cart[key];
      const item = menu.find((m) => m.id === line.id);
      const price = unitPrice(item, line.size, line.addons) * line.qty;
      const extras = line.addons.map((a) => addons.find((x) => x.id === a).name).join(', ');
      total += price;
      count += line.qty;
      return `
        <li>
          <span class="name">${item.name} <small>${SIZES[line.size]} pcs${extras ? ' + ' + extras : ''}</small></span>
          <span class="qty">
            <button data-act="minus" data-key="${key}" aria-label="Remove one">-</button>
            <span>${line.qty}</span>
            <button data-act="plus" data-key="${key}" aria-label="Add one">+</button>
          </span>
          <span class="line">${peso(price)}</span>
        </li>`;
    })
    .join('');

  $('#cartEmpty').style.display = keys.length ? 'none' : 'block';
  $('#cartTotal').textContent = peso(total);

  const badge = $('.cart-count');
  badge.textContent = count;
  badge.classList.remove('bump');
  void badge.offsetWidth; // restart animation
  badge.classList.add('bump');
}

$('#cartList').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const key = btn.dataset.key;
  cart[key].qty += btn.dataset.act === 'plus' ? 1 : -1;
  if (cart[key].qty <= 0) delete cart[key];
  renderCart();
});

// ---------- ORDER FORM ----------
const orderForm = $('#orderForm');
const ORDER_API_URL = 'https://takoyaki-production-e321499a.up.railway.app/orders.php';

orderForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const msg = $('#formMsg');
  const name = form.name.value.trim();
  const phone = form.phone.value.trim();
  const address = form.address.value.trim();
  const landmark = form.landmark.value.trim();
  msg.classList.add('error');

  if (!Object.keys(cart).length) return (msg.textContent = 'Please add at least one item to your order.');
  if (!name) return (msg.textContent = 'Please enter your name.');
  if (!/^(09|\+639)\d{9}$/.test(phone.replace(/\s/g, ''))) return (msg.textContent = 'Please enter a valid PH mobile number.');
  if (address.length < 8) return (msg.textContent = 'Please enter your complete delivery address.');

  const submitButton = $('button[type="submit"]', form);
  const originalButtonText = submitButton.textContent;
  submitButton.disabled = true;
  submitButton.textContent = 'Saving order...';
  msg.classList.remove('error');
  msg.textContent = '';

  const items = Object.values(cart).map((line) => ({
    flavorId: line.id,
    sizeIndex: line.size,
    addons: line.addons,
    quantity: line.qty,
  }));

  try {
    const response = await fetch(ORDER_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { name, phone, address, landmark },
        paymentMethod: 'cash',
        items,
      }),
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.success) {
      throw new Error(result.message || 'The order could not be saved.');
    }

    const total = peso(Number(result.order.total));
    msg.textContent = `Thank you, ${name}! Order ${result.order.code} (${total}) was saved and will be delivered to ${address}${landmark ? ' (' + landmark + ')' : ''}. Payment: cash.`;
    Object.keys(cart).forEach((k) => delete cart[k]);
    renderCart();
    form.reset();
    showToast(`Order ${result.order.code} placed!`);
  } catch (error) {
    msg.classList.add('error');
    msg.textContent = error.message === 'Failed to fetch'
      ? 'The order server is unavailable. Please try again later.'
      : error.message;
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = originalButtonText;
  }
});

// ---------- TOAST ----------
let toastTimer;
function showToast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2000);
}

// ---------- NAV ----------
const nav = $('.nav');
window.addEventListener('scroll', () => nav.classList.toggle('scrolled', window.scrollY > 40));

const toggle = $('.nav-toggle');
const links = $('.nav-links');
toggle.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
});
links.addEventListener('click', (e) => {
  if (e.target.closest('a')) links.classList.remove('open');
});

// ---------- REVEAL ON SCROLL ----------
const observer = new IntersectionObserver(
  (entries) => entries.forEach((en) => en.isIntersecting && en.target.classList.add('visible')),
  { threshold: 0.15 }
);
document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

// ---------- INIT ----------
$('#year').textContent = new Date().getFullYear();
renderMenu();
renderCart();
$('.cart-count').classList.remove('bump');
