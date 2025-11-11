const LS_KEY = "shoe_admin_orders_v1";
const LS_RIDERS = "shoe_admin_riders_v1";

const SAMPLE_ORDERS = [
  { id: generateId(), customer: "John Paul Barbado", item: "Air Max 270", status: "Pending", rider: "", date: "2025-10-30", amount: 3999 },
  { id: generateId(), customer: "Jane Cruz", item: "Jordan 1 Retro", status: "On Delivery", rider: "Rider 2", date: "2025-10-31", amount: 6999 },
  { id: generateId(), customer: "Mark Santos", item: "Classic Runner", status: "Preparing", rider: "", date: "2025-11-01", amount: 2599 },
  { id: generateId(), customer: "Ana Lopez", item: "Running Elite", status: "Delivered", rider: "Rider 1", date: "2025-10-28", amount: 4999 },
];

const SAMPLE_RIDERS = [
  { id: 'r1', name: 'Rider 1', online: true, onTrip: false },
  { id: 'r2', name: 'Rider 2', online: true, onTrip: true },
  { id: 'r3', name: 'Rider 3', online: false, onTrip: false }
];


function generateId(){ return 'o' + Math.random().toString(36).slice(2,9); }
function currency(n){ return Number(n).toLocaleString('en-PH'); }


function loadOrders(){
  const raw = localStorage.getItem(LS_KEY);
  if(raw) return JSON.parse(raw);
  localStorage.setItem(LS_KEY, JSON.stringify(SAMPLE_ORDERS));
  return SAMPLE_ORDERS.slice();
}
function saveOrders(arr){
  localStorage.setItem(LS_KEY, JSON.stringify(arr));
}

function loadRiders(){
  const raw = localStorage.getItem(LS_RIDERS);
  if(raw) return JSON.parse(raw);
  localStorage.setItem(LS_RIDERS, JSON.stringify(SAMPLE_RIDERS));
  return SAMPLE_RIDERS.slice();
}
function saveRiders(arr){
  localStorage.setItem(LS_RIDERS, JSON.stringify(arr));
}

let orders = loadOrders();
let riders = loadRiders();
let filterStatus = 'all';
let searchQuery = '';

const ordersTbody = document.getElementById('ordersTbody');
const kpiTotal = document.getElementById('kpiTotal');
const kpiRevenue = document.getElementById('kpiRevenue');
const kpiRiders = document.getElementById('kpiRiders');
const kpiOnTrip = document.getElementById('kpiOnTrip');
const kpiPending = document.getElementById('kpiPending');
const kpiEstToday = document.getElementById('kpiEstToday');
const modalBackdrop = document.getElementById('modalBackdrop');
const modalContent = document.getElementById('modalContent');
const filterSelect = document.getElementById('filterStatus');
const searchInput = document.getElementById('searchInput');

function renderStats(){
  const total = orders.length;
  const revenue = orders.reduce((s,o)=> s + (Number(o.amount)||0), 0);
  const activeRiders = riders.filter(r => r.online).length;
  const onTrip = riders.filter(r => r.onTrip).length;
  const pending = orders.filter(o => o.status === 'Pending' || o.status === 'Preparing' || o.status === 'On Delivery').length;
  // estimate today: count orders with date >= today
  const todayStr = new Date().toISOString().slice(0,10);
  const estToday = orders.filter(o => o.date === todayStr).length;

  kpiTotal.textContent = total;
  kpiRevenue.textContent = currency(revenue);
  kpiRiders.textContent = activeRiders;
  kpiOnTrip.textContent = onTrip;
  kpiPending.textContent = pending;
  kpiEstToday.textContent = estToday;
}

function statusClass(status){
  if(status === 'Pending') return 'status st-pending';
  if(status === 'Preparing') return 'status st-prep';
  if(status === 'On Delivery' || status === 'On Delivery') return 'status st-ondelivery';
  if(status === 'Delivered') return 'status st-delivered';
  if(status === 'Cancelled') return 'status st-cancel';
  return 'status';
}

function renderTable(){
  ordersTbody.innerHTML = '';
  const q = searchQuery.trim().toLowerCase();
  const filtered = orders.filter(o => {
    if(filterStatus !== 'all' && o.status !== filterStatus) return false;
    if(q) {
      return o.customer.toLowerCase().includes(q) || o.item.toLowerCase().includes(q) || o.rider.toLowerCase().includes(q) || o.id.toLowerCase().includes(q);
    }
    return true;
  });

  filtered.sort((a,b)=> b.date.localeCompare(a.date)); // recent first

  filtered.forEach((o, idx) => {
    const tr = document.createElement('tr');

    const idTd = document.createElement('td');
    idTd.innerHTML = `<div style="font-weight:800; color:var(--text)">#${o.id.slice(-5)}</div><div class="small muted">${o.id}</div>`;
    tr.appendChild(idTd);

    const custTd = document.createElement('td');
    custTd.innerHTML = `<div style="font-weight:700; color:var(--text)">${o.customer}</div><div class="small muted">${o.phone||''}</div>`;
    tr.appendChild(custTd);

    const itemTd = document.createElement('td');
    itemTd.innerHTML = `<div style="font-weight:700; color:var(--text)">${o.item}</div><div class="small muted">₱${currency(o.amount||0)}</div>`;
    tr.appendChild(itemTd);

    const statusTd = document.createElement('td');
    const span = document.createElement('span');
    span.className = statusClass(o.status);
    span.textContent = o.status;
    statusTd.appendChild(span);
    tr.appendChild(statusTd);

    const riderTd = document.createElement('td');
    riderTd.innerHTML = o.rider ? `<div style="font-weight:700">${o.rider}</div><div class="small muted">Assigned</div>` : `<div class="small muted">—</div>`;
    tr.appendChild(riderTd);

    const dateTd = document.createElement('td');
    dateTd.innerHTML = `<div>${o.date}</div><div class="small muted">${o.time||''}</div>`;
    tr.appendChild(dateTd);

    const actionsTd = document.createElement('td');
    actionsTd.className = 'actions';
  
    const btnEdit = document.createElement('button');
    btnEdit.title = 'Edit';
    btnEdit.innerHTML = '<i class="fa-solid fa-pen-to-square"></i>';
    btnEdit.addEventListener('click', ()=> openEditModal(o.id));
    actionsTd.appendChild(btnEdit);
    
    const btnAssign = document.createElement('button');
    btnAssign.title = 'Assign Rider';
    btnAssign.innerHTML = '<i class="fa-solid fa-motorcycle"></i>';
    btnAssign.addEventListener('click', ()=> openAssignModal(o.id));
    actionsTd.appendChild(btnAssign);
    
    const btnStatus = document.createElement('button');
    btnStatus.title = 'Change Status';
    btnStatus.innerHTML = '<i class="fa-solid fa-rotate"></i>';
    btnStatus.addEventListener('click', ()=> openStatusMenu(o.id));
    actionsTd.appendChild(btnStatus);
    
    const btnDel = document.createElement('button');
    btnDel.title = 'Delete';
    btnDel.style.background = 'linear-gradient(90deg,#e74c3c,#ff607a)';
    btnDel.innerHTML = '<i class="fa-solid fa-trash"></i>';
    btnDel.addEventListener('click', ()=> openDeleteModal(o.id));
    actionsTd.appendChild(btnDel);

    tr.appendChild(actionsTd);

    ordersTbody.appendChild(tr);
  });
}

function openModal(html){
  modalContent.innerHTML = html;
  modalBackdrop.style.display = 'flex';

  const closeBtns = modalContent.querySelectorAll('[data-close]');
  closeBtns.forEach(b => b.addEventListener('click', closeModal));
}

function closeModal(){
  modalBackdrop.style.display = 'none';
  modalContent.innerHTML = '';
}

function openAddModal(){
  const today = new Date().toISOString().slice(0,10);
  const html = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <h4>New Order</h4>
      <button data-close class="btn ghost">Close</button>
    </div>
    <div style="margin-top:12px;">
      <div class="form-grid">
        <div class="field"><label class="small">Customer</label><input id="f_customer" type="text" placeholder="Customer name"></div>
        <div class="field"><label class="small">Phone</label><input id="f_phone" type="text" placeholder="+63"></div>
        <div class="field"><label class="small">Item</label><input id="f_item" type="text" placeholder="Shoe model"></div>
        <div class="field"><label class="small">Amount (PHP)</label><input id="f_amount" type="text" placeholder="3999"></div>
        <div class="field"><label class="small">Date</label><input id="f_date" type="date" value="${today}"></div>
        <div class="field"><label class="small">Status</label>
          <select id="f_status">
            <option>Pending</option>
            <option>Preparing</option>
            <option>On Delivery</option>
            <option>Delivered</option>
            <option>Cancelled</option>
          </select>
        </div>
      </div>
      <div style="margin-top:10px;" class="modal-foot">
        <button data-close class="btn ghost">Cancel</button>
        <button id="saveNewOrderBtn" class="btn">Create Order</button>
      </div>
    </div>
  `;
  openModal(html);
  document.getElementById('saveNewOrderBtn').addEventListener('click', ()=>{
    const newOrder = {
      id: generateId(),
      customer: document.getElementById('f_customer').value || 'Guest',
      phone: document.getElementById('f_phone').value || '',
      item: document.getElementById('f_item').value || 'Item',
      amount: Number(document.getElementById('f_amount').value || 0),
      date: document.getElementById('f_date').value || new Date().toISOString().slice(0,10),
      time: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),
      status: document.getElementById('f_status').value
    };
    orders.push(newOrder);
    saveOrders(orders);
    renderTable(); renderStats();
    closeModal();
  });
}

/* Edit order */
function openEditModal(id){
  const o = orders.find(x=>x.id===id);
  if(!o) return alert('Order not found');
  const html = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <h4>Edit Order</h4>
      <button data-close class="btn ghost">Close</button>
    </div>
    <div style="margin-top:12px;">
      <div class="form-grid">
        <div class="field"><label class="small">Customer</label><input id="f_customer" type="text" value="${escapeHtml(o.customer)}"></div>
        <div class="field"><label class="small">Phone</label><input id="f_phone" type="text" value="${escapeHtml(o.phone||'')}"></div>
        <div class="field"><label class="small">Item</label><input id="f_item" type="text" value="${escapeHtml(o.item)}"></div>
        <div class="field"><label class="small">Amount (PHP)</label><input id="f_amount" type="text" value="${o.amount||0}"></div>
        <div class="field"><label class="small">Date</label><input id="f_date" type="date" value="${o.date}"></div>
        <div class="field"><label class="small">Status</label>
          <select id="f_status">
            <option ${o.status==='Pending'?'selected':''}>Pending</option>
            <option ${o.status==='Preparing'?'selected':''}>Preparing</option>
            <option ${o.status==='On Delivery'?'selected':''}>On Delivery</option>
            <option ${o.status==='Delivered'?'selected':''}>Delivered</option>
            <option ${o.status==='Cancelled'?'selected':''}>Cancelled</option>
          </select>
        </div>
      </div>
      <div style="margin-top:10px;" class="modal-foot">
        <button data-close class="btn ghost">Cancel</button>
        <button id="saveEditOrderBtn" class="btn">Save Changes</button>
      </div>
    </div>
  `;
  openModal(html);
  document.getElementById('saveEditOrderBtn').addEventListener('click', ()=>{
    o.customer = document.getElementById('f_customer').value || o.customer;
    o.phone = document.getElementById('f_phone').value || o.phone;
    o.item = document.getElementById('f_item').value || o.item;
    o.amount = Number(document.getElementById('f_amount').value || o.amount);
    o.date = document.getElementById('f_date').value || o.date;
    o.status = document.getElementById('f_status').value || o.status;
    saveOrders(orders);
    renderTable(); renderStats(); closeModal();
  });
}

/* Assign rider modal */
function openAssignModal(id){
  const o = orders.find(x=>x.id===id);
  if(!o) return;
  const opts = riders.map(r => `<option value="${escapeHtml(r.name)}" ${o.rider===r.name?'selected':''}>${escapeHtml(r.name)} ${r.online? '(online)':''}</option>`).join('');
  const html = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <h4>Assign Rider — ${escapeHtml(o.customer)}</h4>
      <button data-close class="btn ghost">Close</button>
    </div>
    <div style="margin-top:10px;">
      <div class="field"><label class="small">Select Rider</label>
        <select id="selRider">${opts}</select>
      </div>
      <div style="margin-top:12px;" class="modal-foot">
        <button data-close class="btn ghost">Cancel</button>
        <button id="saveAssign" class="btn">Assign</button>
      </div>
    </div>
  `;
  openModal(html);
  document.getElementById('saveAssign').addEventListener('click', ()=>{
    const name = document.getElementById('selRider').value;
    o.rider = name;
    if(!o.status || o.status==='Pending') o.status = 'On Delivery';
    saveOrders(orders); renderTable(); renderStats(); closeModal();
  });
}

/* Delete */
function openDeleteModal(id){
  const o = orders.find(x=>x.id===id);
  if(!o) return;
  const html = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <h4>Delete Order</h4>
      <button data-close class="btn ghost">Close</button>
    </div>
    <div style="margin-top:12px;">
      <p class="small muted">Are you sure you want to delete order <strong>#${o.id.slice(-5)}</strong> — <em>${escapeHtml(o.item)}</em> for <strong>${escapeHtml(o.customer)}</strong>?</p>
      <div class="modal-foot">
        <button data-close class="btn ghost">Cancel</button>
        <button id="confirmDel" class="btn" style="background:linear-gradient(90deg,#e74c3c,#ff607a)">Delete</button>
      </div>
    </div>
  `;
  openModal(html);
  document.getElementById('confirmDel').addEventListener('click', ()=>{
    orders = orders.filter(x=>x.id!==id);
    saveOrders(orders); renderTable(); renderStats(); closeModal();
  });
}

/* Status quick menu */
function openStatusMenu(id){
  const o = orders.find(x=>x.id===id);
  if(!o) return;
  const html = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <h4>Change Status</h4>
      <button data-close class="btn ghost">Close</button>
    </div>
    <div style="margin-top:12px;">
      <div class="field"><label class="small">Status</label>
        <select id="selStatus">
          <option ${o.status==='Pending'?'selected':''}>Pending</option>
          <option ${o.status==='Preparing'?'selected':''}>Preparing</option>
          <option ${o.status==='On Delivery'?'selected':''}>On Delivery</option>
          <option ${o.status==='Delivered'?'selected':''}>Delivered</option>
          <option ${o.status==='Cancelled'?'selected':''}>Cancelled</option>
        </select>
      </div>
      <div class="modal-foot">
        <button data-close class="btn ghost">Cancel</button>
        <button id="saveStatus" class="btn">Save</button>
      </div>
    </div>
  `;
  openModal(html);
  document.getElementById('saveStatus').addEventListener('click', ()=>{
    o.status = document.getElementById('selStatus').value;
    if(o.status === 'Delivered') o.rider = o.rider || '—';
    saveOrders(orders); renderTable(); renderStats(); closeModal();
  });
}

/* ----- UI wiring ----- */
document.getElementById('btnAddOrder').addEventListener('click', openAddModal);
document.getElementById('btnAddOrder2').addEventListener('click', openAddModal);
document.getElementById('btnToggleSidebar').addEventListener('click', ()=>{
  document.getElementById('app').classList.toggle('collapsed');
});
filterSelect.addEventListener('change', (e)=> { filterStatus = e.target.value; renderTable(); });
searchInput.addEventListener('input', (e)=> { searchQuery = e.target.value; renderTable(); });

document.getElementById('btnExportMock').addEventListener('click', ()=>{
  // simple CSV export of current filtered rows
  const header = ['id','customer','item','status','rider','date','amount'];
  const rows = orders.map(o => header.map(h => `"${(o[h]||'').toString().replace(/"/g,'""')}"`).join(','));
  const csv = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'orders_export.csv';
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
});

/* Escape helper to avoid HTML injections in modal inputs */
function escapeHtml(str){
  if(!str) return '';
  return String(str).replace(/[&<>"']/g, function(m){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]; });
}

/* initial render */
renderTable();
renderStats();

/* Close modal clicking backdrop */
modalBackdrop.addEventListener('click', (e)=> { if(e.target === modalBackdrop) closeModal(); });

/* Navigation link animation (client side) */
document.querySelectorAll('#nav a').forEach(a=>{
  a.addEventListener('click', (e)=>{
    document.querySelectorAll('#nav a').forEach(x=>x.classList.remove('active'));
    a.classList.add('active');
    // simulated navigate: scroll to top or focus
    window.scrollTo({top:0,behavior:'smooth'});
  });
});

/* simple responsive behavior: collapse if small */
function checkResponsive(){ if(window.innerWidth < 980) document.getElementById('app').classList.add('collapsed'); else document.getElementById('app').classList.remove('collapsed'); }
window.addEventListener('resize', checkResponsive); checkResponsive();