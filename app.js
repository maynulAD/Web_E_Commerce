// app.js - front-end logic (works with API or falls back to demo mode)
let PRODUCTS = []; // cached list

async function fetchProductsFromApi() {
  try {
    const res = await fetch('./api/products.php');
    if (!res.ok) throw new Error('API fetch failed');
    return await res.json();
  } catch (err) {
    // fallback
    const fallback = await fetch('./products.json');
    if (!fallback.ok) return [];
    return await fallback.json();
  }
}

function renderProducts(list) {
  PRODUCTS = list;
  const container = document.getElementById('products');
  if (!container) return;

  // build category options
  const categories = Array.from(new Set(list.map(p => p.category || '').filter(Boolean)));
  const catSelect = document.getElementById('categorySelect');
  if (catSelect) {
    // clear existing except first
    catSelect.querySelectorAll('option:not(:first-child)').forEach(o => o.remove());
    categories.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      catSelect.appendChild(opt);
    });
  }

  container.innerHTML = list.map(p => {
    const img = p.image ? p.image : 'fridge.jpg';
    return `
      <div class="card" data-id="${p.id}">
        <img class="product-image" src="${img}" alt="${escapeHtml(p.name)}" loading="lazy">
        <h3>${escapeHtml(p.name)}</h3>
        <p>${escapeHtml(p.description || '')}</p>
        <div class="meta">
          <div>$${Number(p.price).toFixed(2)}</div>
          <div>Stock: ${Number(p.stock)}</div>
        </div>
        <button class="btn-add" data-id="${p.id}">Add to cart</button>
        <a class="view-link" href="product.html?id=${encodeURIComponent(p.id)}" style="margin-top:8px;display:inline-block;color:var(--accent)">View</a>
      </div>`;
  }).join('');

  // attach handlers
  container.querySelectorAll('.btn-add').forEach(btn=>{
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      const success = await addToCart(id, 1);
      alert(success ? 'Added to cart' : 'Failed to add (API may be offline; using demo storage)');
    });
  });
}

function escapeHtml(s='') {
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[c]);
}

async function loadAndRenderProducts() {
  const list = await fetchProductsFromApi();
  renderProducts(list);
}

function filterProducts() {
  const q = (document.getElementById('searchInput')?.value || '').toLowerCase();
  const cat = (document.getElementById('categorySelect')?.value || '');
  const filtered = PRODUCTS.filter(p => {
    if (cat && (p.category || '') !== cat) return false;
    if (!q) return true;
    return (p.name||'').toLowerCase().includes(q) || (p.description||'').toLowerCase().includes(q) || (p.category||'').toLowerCase().includes(q);
  });
  const container = document.getElementById('products');
  if (!container) return;
  container.innerHTML = filtered.map(p => {
    const img = p.image ? p.image : 'fridge.jpg';
    return `
      <div class="card" data-id="${p.id}">
        <img class="product-image" src="${img}" alt="${escapeHtml(p.name)}" loading="lazy">
        <h3>${escapeHtml(p.name)}</h3>
        <p>${escapeHtml(p.description || '')}</p>
        <div class="meta">
          <div>$${Number(p.price).toFixed(2)}</div>
          <div>Stock: ${Number(p.stock)}</div>
        </div>
        <button class="btn-add" data-id="${p.id}">Add to cart</button>
        <a class="view-link" href="product.html?id=${encodeURIComponent(p.id)}" style="margin-top:8px;display:inline-block;color:var(--accent)">View</a>
      </div>`;
  }).join('');

  container.querySelectorAll('.btn-add').forEach(btn=>{
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      const success = await addToCart(id, 1);
      alert(success ? 'Added to cart' : 'Failed to add (API may be offline; using demo storage)');
    });
  });
}

/* ------------------- Cart handling ------------------- */
/**
 * Try to call API to add to cart. If API not available, store in localStorage 'demo_cart'.
 * We store objects {id,name,price,quantity,image}
 */
async function addToCart(productId, quantity=1) {
  // try API
  try {
    const form = new FormData();
    form.append('product_id', productId);
    form.append('quantity', quantity);
    const res = await fetch('./api/cart/add_to_cart.php', {method:'POST', body: form});
    if (res.ok) {
      const j = await res.json();
      return j.success === true;
    } else {
      throw new Error('API error');
    }
  } catch (err) {
    // fallback to local demo cart
    let cart = JSON.parse(localStorage.getItem('demo_cart') || '[]');
    const prod = PRODUCTS.find(p => String(p.id) === String(productId));
    if (!prod) return false;
    const found = cart.find(x => String(x.id) === String(productId));
    if (found) found.quantity = Number(found.quantity) + Number(quantity);
    else cart.push({ id: prod.id, name: prod.name, price: Number(prod.price), quantity: Number(quantity), image: prod.image || '' });
    localStorage.setItem('demo_cart', JSON.stringify(cart));
    return true;
  }
}

async function loadCartForPage() {
  const target = document.getElementById('cartItems');
  if (!target) return;

  // try API
  try {
    const res = await fetch('./api/cart/get_cart.php');
    if (res.ok) {
      const j = await res.json();
      if (Array.isArray(j)) renderCartItems(j);
      else renderCartItems([]);
      return;
    } else {
      throw new Error('API cart fetch failed');
    }
  } catch (err) {
    // fallback to localStorage
    const cart = JSON.parse(localStorage.getItem('demo_cart') || '[]');
    renderCartItems(cart);
  }
}

function renderCartItems(items) {
  const list = items || [];
  const target = document.getElementById('cartItems');
  const summary = document.getElementById('cartSummary');
  if (!target || !summary) return;

  if (list.length === 0) {
    target.innerHTML = '<p>Your cart is empty.</p>';
    summary.textContent = '';
    return;
  }
  let total = 0;
  target.innerHTML = list.map(it => {
    const subtotal = Number(it.price) * Number(it.quantity);
    total += subtotal;
    const img = it.image || 'fridge.jpg';
    return `<div class="cart-item">
      <img src="${img}" alt="${escapeHtml(it.name)}">
      <div style="flex:1">
        <div><strong>${escapeHtml(it.name)}</strong></div>
        <div>Qty: ${it.quantity} • $${Number(it.price).toFixed(2)} each</div>
        <div>Subtotal: $${subtotal.toFixed(2)}</div>
      </div>
    </div>`;
  }).join('');
  summary.textContent = 'Total: $' + total.toFixed(2);
}

async function checkoutCart() {
  // try API checkout
  try {
    const res = await fetch('./api/checkout.php', {method:'POST'});
    if (res.ok) {
      const j = await res.json();
      if (j.success) {
        alert('Order placed. Order ID: ' + j.order_id);
        return true;
      } else throw new Error(j.error || 'Checkout failed');
    } else {
      throw new Error('API checkout failed');
    }
  } catch (err) {
    // fallback: clear demo cart
    localStorage.removeItem('demo_cart');
    alert('Demo checkout complete (cart cleared). In production the order would be stored on the server.');
    return true;
  }
}

/* ------------------- Register & Login handlers ------------------- */
document.addEventListener('DOMContentLoaded', () => {
  // index page
  if (document.getElementById('products')) {
    loadAndRenderProducts();
    const search = document.getElementById('searchInput');
    const cat = document.getElementById('categorySelect');
    search?.addEventListener('input', debounce(filterProducts, 220));
    cat?.addEventListener('change', filterProducts);
  }

  // product detail page
  if (document.getElementById('productDetail')) {
    (async ()=>{
      const params = new URLSearchParams(window.location.search);
      const id = params.get('id');
      if (!id) { document.getElementById('productDetail').textContent = 'Product ID missing.'; return; }
      const list = await fetchProductsFromApi();
      const p = list.find(x => String(x.id) === String(id));
      if (!p) { document.getElementById('productDetail').textContent = 'Product not found.'; return; }
      PRODUCTS = list;
      const img = p.image || 'fridge.jpg';
      document.getElementById('productDetail').innerHTML = `
        <img src="${img}" alt="${escapeHtml(p.name)}">
        <div>
          <h2>${escapeHtml(p.name)}</h2>
          <p>${escapeHtml(p.description || '')}</p>
          <p><strong>$${Number(p.price).toFixed(2)}</strong></p>
          <p>Stock: ${Number(p.stock)}</p>
          <button id="detailAdd">Add to cart</button>
        </div>
      `;
      document.getElementById('detailAdd').addEventListener('click', async ()=> {
        const ok = await addToCart(p.id, 1);
        alert(ok ? 'Added to cart' : 'Failed to add to cart');
      });
    })();
  }

  // register form
  const regForm = document.getElementById('registerForm');
  if (regForm) {
    regForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const form = new FormData(regForm);
      try {
        const resp = await fetch('./api/auth/register.php', {method:'POST', body: form});
        if (resp.ok) {
          const j = await resp.json();
          if (j.success) {
            document.getElementById('registerMsg').textContent = 'Registered successfully. You can login.';
            regForm.reset();
            return;
          } else {
            document.getElementById('registerMsg').textContent = j.error || 'Registration failed';
            return;
          }
        } else throw new Error('API fail');
      } catch (err) {
        document.getElementById('registerMsg').textContent = 'Server not available — demo only. (No account created)';
      }
    });
  }

  // login
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const form = new FormData(loginForm);
      try {
        const resp = await fetch('./api/auth/login.php', {method:'POST', body: form});
        if (resp.ok) {
          const j = await resp.json();
          if (j.success) {
            document.getElementById('loginMsg').textContent = 'Login successful';
            window.location = 'index.html';
            return;
          } else {
            document.getElementById('loginMsg').textContent = j.error || 'Invalid credentials';
            return;
          }
        } else throw new Error('API fail');
      } catch (err) {
        document.getElementById('loginMsg').textContent = 'Server not available — demo mode. (Login skipped)';
      }
    });
  }

  // cart page
  if (document.getElementById('cartItems')) {
    loadCartForPage();
    document.getElementById('checkoutBtn').addEventListener('click', async ()=>{
      const ok = await checkoutCart();
      if (ok) {
        loadCartForPage(); // refresh
      }
    });
  }
});

/* ------------------- small helpers ------------------- */
function debounce(fn, wait=200) {
  let t;
  return (...args)=>{ clearTimeout(t); t = setTimeout(()=>fn(...args), wait); };
}
