// A tiny made-up shop. No framework, no build step, nothing is sent anywhere.
// ?account=full | small | empty   chooses the made-up data
// ?look=new                       is the switch: put your new design behind html[data-look="new"]
const query = new URLSearchParams(location.search);
const account = ['full', 'small', 'empty'].includes(query.get('account')) ? query.get('account') : 'full';
if (query.get('look') === 'new') document.documentElement.dataset.look = 'new';

const page = document.body.dataset.page;
const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const money = (n) => '$' + n.toFixed(2);

function header() {
  const bar = document.querySelector('.bar');
  bar.append(el('b', 'Tin Whistle Toys'));
  for (const [name, file] of [['Orders Management', 'index.html'], ['Customer List', 'customers.html'], ['Settings / Configuration', 'settings.html']]) {
    const link = el('a', name);
    link.href = file + location.search;
    bar.append(link);
  }
}

let orders = [];

function showOrders(filter = 'all') {
  const list = $('list');
  list.replaceChildren();
  const shown = orders.filter((o) => filter === 'all' || o.state === filter);
  if (!shown.length) return list.append(el('p', 'No data.'));
  for (const order of shown) {
    const card = el('article', undefined, 'order');
    card.append(el('h2', 'Order Number: ' + order.id));
    const facts = el('dl');
    for (const [k, v] of [['Customer Name:', order.customer], ['Order Items:', order.items], ['Order Total:', money(order.total)], ['Order Date:', order.date], ['Order Status:', order.code]]) {
      facts.append(el('dt', k), el('dd', v));
    }
    const more = el('button', 'View Order Details', 'b blue');
    more.onclick = () => openOrder(order);
    card.append(facts, el('p', 'Click the button below to view the details of this order.', 'note'), more);
    list.append(card);
  }
}

function openOrder(order) {
  const panel = $('panel');
  panel.replaceChildren(
    el('h2', 'Order Details'),
    el('p', 'Order Number: ' + order.id),
    el('p', 'Customer Name: ' + order.customer),
    el('p', 'Order Items: ' + order.items),
    el('p', 'Order Total: ' + money(order.total)),
    el('p', 'Order Status: ' + order.code),
  );
  const cancel = el('button', 'Cancel', 'b red');
  const close = el('button', 'Close', 'b green');
  cancel.onclick = () => { $('ask').hidden = false; };
  close.onclick = () => { panel.hidden = true; };
  panel.append(cancel, ' ', close);
  panel.hidden = false;
  $('ask-no').onclick = () => { $('ask').hidden = true; };
  $('ask-yes').onclick = () => {
    order.state = 'cancelled';
    order.code = 'CANC';
    $('ask').hidden = true;
    panel.hidden = true;
    showOrders();
  };
}

function showCustomers(customers) {
  if (!customers.length) return $('list').append(el('p', 'No data.'));
  const table = el('table');
  const head = el('tr');
  for (const name of ['Customer Name', 'Town', 'Number Of Orders']) head.append(el('th', name));
  table.append(head);
  for (const c of customers) {
    const row = el('tr');
    row.append(el('td', c.name), el('td', c.town), el('td', String(c.orders)));
    table.append(row);
  }
  $('list').append(table);
}

function settings() {
  const form = $('settings');
  const saved = JSON.parse(localStorage.getItem('settings') || '{}');
  for (const field of form.elements) {
    if (!field.name) continue;
    if (field.type === 'checkbox') field.checked = Boolean(saved[field.name]);
    else field.value = saved[field.name] || '';
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    localStorage.setItem('settings', JSON.stringify(data));
    $('saved').hidden = false;
  };
}

header();
if (page === 'settings') settings();
if (page === 'orders' || page === 'customers') {
  fetch(`data/${account}.json`).then((r) => r.json()).then((data) => {
    if (page === 'customers') return showCustomers(data.customers);
    orders = data.orders;
    showOrders();
    for (const button of document.querySelectorAll('[data-filter]')) button.onclick = () => showOrders(button.dataset.filter);
  });
}
