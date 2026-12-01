const STORAGE_COMPANY = "cotizador_pro_empresa_v1";
const STORAGE_HISTORY = "cotizador_pro_historial_v1";
const STORAGE_SEQ = "cotizador_pro_secuencia_v1";

const $ = (id) => document.getElementById(id);

let logoDataUrl = "";
let items = [
  { desc: "Diseño y desarrollo de página web profesional", qty: 1, price: 650000 },
  { desc: "Configuración de dominio, WhatsApp y formulario", qty: 1, price: 150000 },
];

function todayISO() {
  const d = new Date();
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 10);
}

function addDaysFormatted(isoDate, days) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + (Number(days) || 0));
  return dt.toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateNice(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatMoney(value, currency) {
  const num = Number(value) || 0;
  const zeroDecimals = currency === "COP";
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: currency || "COP",
    minimumFractionDigits: zeroDecimals ? 0 : 2,
    maximumFractionDigits: zeroDecimals ? 0 : 2,
  }).format(num);
}

function nextQuoteNumber() {
  const year = new Date().getFullYear();
  const seq = Number(localStorage.getItem(STORAGE_SEQ) || "0") + 1;
  return `COT-${year}-${String(seq).padStart(3, "0")}`;
}

function bumpQuoteSequence() {
  const seq = Number(localStorage.getItem(STORAGE_SEQ) || "0") + 1;
  localStorage.setItem(STORAGE_SEQ, String(seq));
}

function saveCompany() {
  const data = {
    nombre: $("emp-nombre").value.trim(),
    nit: $("emp-nit").value.trim(),
    tel: $("emp-tel").value.trim(),
    email: $("emp-email").value.trim(),
    ciudad: $("emp-ciudad").value.trim(),
    logo: logoDataUrl,
  };
  localStorage.setItem(STORAGE_COMPANY, JSON.stringify(data));
}

function loadCompany() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_COMPANY) || "null");
    if (saved) {
      $("emp-nombre").value = saved.nombre || "Jairo Rodríguez — Soluciones Digitales";
      $("emp-nit").value = saved.nit || "";
      $("emp-tel").value = saved.tel || "+57 300 000 0000";
      $("emp-email").value = saved.email || "";
      $("emp-ciudad").value = saved.ciudad || "Colombia";
      logoDataUrl = saved.logo || "";
      return;
    }
  } catch {}
  $("emp-nombre").value = "Jairo Rodríguez — Soluciones Digitales";
  $("emp-tel").value = "+57 300 000 0000";
  $("emp-ciudad").value = "Colombia";
}

function renderItemInputs() {
  const container = $("items-container");
  container.innerHTML = "";
  items.forEach((item, idx) => {
    const row = document.createElement("div");
    row.className = "item-row";
    row.innerHTML = `
      <input type="text" data-field="desc" data-idx="${idx}" value="${escapeAttr(item.desc)}" placeholder="Descripción del servicio o producto" />
      <input type="number" min="1" step="1" data-field="qty" data-idx="${idx}" value="${item.qty}" placeholder="Cant." />
      <input type="number" min="0" step="100" data-field="price" data-idx="${idx}" value="${item.price}" placeholder="Precio" />
      <button type="button" class="btn-del" data-del="${idx}" title="Eliminar">×</button>
    `;
    container.appendChild(row);
  });
}

function escapeAttr(str) {
  return String(str || "").replace(/"/g, "&quot;");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function calcTotals() {
  const subtotal = items.reduce(
    (sum, it) => sum + (Number(it.qty) || 0) * (Number(it.price) || 0),
    0
  );
  const descPct = Math.max(0, Math.min(100, Number($("cot-descuento").value) || 0));
  const ivaPct = Math.max(0, Number($("cot-iva").value) || 0);
  const descuento = subtotal * (descPct / 100);
  const baseIva = subtotal - descuento;
  const iva = baseIva * (ivaPct / 100);
  const total = baseIva + iva;
  return { subtotal, descPct, descuento, ivaPct, iva, total };
}

function updatePreview() {
  const currency = $("cot-moneda").value;
  const empNombre = $("emp-nombre").value.trim() || "Tu Empresa";
  const empMeta = [
    $("emp-nit").value.trim() ? `NIT/Doc: ${$("emp-nit").value.trim()}` : "",
    $("emp-ciudad").value.trim(),
    $("emp-tel").value.trim(),
    $("emp-email").value.trim(),
  ]
    .filter(Boolean)
    .join("\n");

  $("pv-emp-nombre").textContent = empNombre;
  $("pv-emp-meta").textContent = empMeta;

  const logoImg = $("pv-logo");
  if (logoDataUrl) {
    logoImg.src = logoDataUrl;
    logoImg.classList.remove("hidden");
  } else {
    logoImg.classList.add("hidden");
  }

  $("pv-numero").textContent = $("cot-numero").value.trim() || "COT-001";
  $("pv-fecha").textContent = formatDateNice($("cot-fecha").value);
  $("pv-vence").textContent = addDaysFormatted($("cot-fecha").value, $("cot-validez").value);

  $("pv-cli-nombre").textContent = $("cli-nombre").value.trim() || "Cliente General";
  const cliSub = [$("cli-empresa").value.trim(), $("cli-tel").value.trim()]
    .filter(Boolean)
    .join(" · ");
  $("pv-cli-sub").textContent = cliSub;

  const tbody = $("pv-items");
  tbody.innerHTML = items
    .map((it) => {
      const qty = Number(it.qty) || 0;
      const price = Number(it.price) || 0;
      return `
      <tr>
        <td>${escapeHtml(it.desc || "Servicio")}</td>
        <td class="num">${qty}</td>
        <td class="num">${formatMoney(price, currency)}</td>
        <td class="num"><strong>${formatMoney(qty * price, currency)}</strong></td>
      </tr>`;
    })
    .join("");

  const t = calcTotals();
  $("pv-subtotal").textContent = formatMoney(t.subtotal, currency);
  $("pv-desc-pct").textContent = t.descPct;
  $("pv-descuento").textContent = `-${formatMoney(t.descuento, currency)}`;
  $("row-descuento").classList.toggle("hidden", t.descPct <= 0);

  $("pv-iva-pct").textContent = t.ivaPct;
  $("pv-iva").textContent = formatMoney(t.iva, currency);
  $("row-iva").classList.toggle("hidden", t.ivaPct <= 0);

  $("pv-total").textContent = formatMoney(t.total, currency);
  $("pv-notas").textContent =
    $("cot-notas").value.trim() ||
    "Forma de pago: 50% de anticipo y 50% contra entrega. Precios sujetos a validez de la cotización.";

  $("pv-footer-contact").textContent = [$("emp-tel").value.trim(), $("emp-email").value.trim()]
    .filter(Boolean)
    .join(" | ");
}

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_HISTORY) || "[]");
  } catch {
    return [];
  }
}

function renderHistory() {
  const hist = getHistory();
  $("historial-count").textContent = String(hist.length);
  const list = $("historial-list");
  if (!hist.length) {
    list.innerHTML = `<p class="muted">Aún no hay cotizaciones guardadas.</p>`;
    return;
  }
  list.innerHTML = hist
    .map(
      (h, i) => `
    <div class="hist-item">
      <div>
        <strong>${escapeHtml(h.numero)} — ${escapeHtml(h.cliente || "Sin cliente")}</strong>
        <span>${escapeHtml(h.fecha)} · ${escapeHtml(h.totalFmt)}</span>
      </div>
      <div class="hist-actions">
        <button class="btn btn-secondary btn-sm" type="button" data-load="${i}">Abrir</button>
        <button class="btn-del" type="button" data-remove="${i}" title="Borrar">×</button>
      </div>
    </div>`
    )
    .join("");
}

function saveCurrentQuote() {
  const currency = $("cot-moneda").value;
  const t = calcTotals();
  const record = {
    numero: $("cot-numero").value.trim() || nextQuoteNumber(),
    fecha: $("cot-fecha").value,
    validez: $("cot-validez").value,
    cliente: $("cli-nombre").value.trim(),
    empresaCliente: $("cli-empresa").value.trim(),
    telCliente: $("cli-tel").value.trim(),
    moneda: currency,
    descuento: $("cot-descuento").value,
    iva: $("cot-iva").value,
    notas: $("cot-notas").value,
    items: JSON.parse(JSON.stringify(items)),
    totalFmt: formatMoney(t.total, currency),
  };

  const hist = getHistory().filter((h) => h.numero !== record.numero);
  hist.unshift(record);
  localStorage.setItem(STORAGE_HISTORY, JSON.stringify(hist.slice(0, 30)));
  bumpQuoteSequence();
  renderHistory();
  alert(`✅ Cotización ${record.numero} guardada en el historial.`);
}

function loadQuote(idx) {
  const h = getHistory()[idx];
  if (!h) return;
  $("cot-numero").value = h.numero;
  $("cot-fecha").value = h.fecha;
  $("cot-validez").value = h.validez;
  $("cli-nombre").value = h.cliente;
  $("cli-empresa").value = h.empresaCliente;
  $("cli-tel").value = h.telCliente;
  $("cot-moneda").value = h.moneda;
  $("cot-descuento").value = h.descuento;
  $("cot-iva").value = h.iva;
  $("cot-notas").value = h.notas;
  items = Array.isArray(h.items) && h.items.length ? h.items : [{ desc: "", qty: 1, price: 0 }];
  renderItemInputs();
  updatePreview();
}

function sendWhatsApp() {
  const currency = $("cot-moneda").value;
  const t = calcTotals();
  const numero = $("cot-numero").value.trim();
  const cliente = $("cli-nombre").value.trim() || "Cliente";
  const empresa = $("emp-nombre").value.trim() || "nuestra empresa";
  const lines = items
    .map((it) => `• ${it.desc} (x${it.qty}): ${formatMoney(it.qty * it.price, currency)}`)
    .join("\n");

  const msg =
    `Hola ${cliente} 👋\n` +
    `Te comparto la *Cotización ${numero}* de *${empresa}*:\n\n` +
    `${lines}\n\n` +
    `*Total:* ${formatMoney(t.total, currency)}\n` +
    `Válida hasta: ${addDaysFormatted($("cot-fecha").value, $("cot-validez").value)}\n\n` +
    `Quedo atento para enviarte el PDF o iniciar el proyecto.`;

  const rawPhone = $("cli-tel").value.replace(/\D/g, "");
  const url = rawPhone
    ? `https://wa.me/${rawPhone}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(url, "_blank");
}

function downloadPDF() {
  const prevTitle = document.title;
  const num = $("cot-numero").value.trim() || "Cotizacion";
  const cli = $("cli-nombre").value.trim();
  document.title = cli ? `${num} - ${cli}` : num;
  window.print();
  setTimeout(() => {
    document.title = prevTitle;
  }, 500);
}

// Eventos
$("items-container").addEventListener("input", (e) => {
  const idx = Number(e.target.dataset.idx);
  const field = e.target.dataset.field;
  if (Number.isNaN(idx) || !field) return;
  items[idx][field] = field === "desc" ? e.target.value : Number(e.target.value);
  updatePreview();
});

$("items-container").addEventListener("click", (e) => {
  if (e.target.dataset.del !== undefined) {
    const idx = Number(e.target.dataset.del);
    if (items.length > 1) {
      items.splice(idx, 1);
      renderItemInputs();
      updatePreview();
    }
  }
});

$("btn-agregar-item").addEventListener("click", () => {
  items.push({ desc: "", qty: 1, price: 0 });
  renderItemInputs();
  updatePreview();
});

["emp-nombre", "emp-nit", "emp-tel", "emp-email", "emp-ciudad"].forEach((id) => {
  $(id).addEventListener("input", () => {
    saveCompany();
    updatePreview();
  });
});

[
  "cot-numero",
  "cot-fecha",
  "cot-validez",
  "cli-nombre",
  "cli-empresa",
  "cli-tel",
  "cot-moneda",
  "cot-descuento",
  "cot-iva",
  "cot-notas",
].forEach((id) => {
  $(id).addEventListener("input", updatePreview);
  $(id).addEventListener("change", updatePreview);
});

$("emp-logo").addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    logoDataUrl = String(reader.result || "");
    saveCompany();
    updatePreview();
  };
  reader.readAsDataURL(file);
});

$("btn-quitar-logo").addEventListener("click", () => {
  logoDataUrl = "";
  $("emp-logo").value = "";
  saveCompany();
  updatePreview();
});

$("btn-guardar").addEventListener("click", saveCurrentQuote);
$("btn-whatsapp").addEventListener("click", sendWhatsApp);
$("btn-pdf").addEventListener("click", downloadPDF);

$("btn-nueva").addEventListener("click", () => {
  $("cot-numero").value = nextQuoteNumber();
  $("cot-fecha").value = todayISO();
  $("cli-nombre").value = "";
  $("cli-empresa").value = "";
  $("cli-tel").value = "";
  items = [{ desc: "Servicio o producto", qty: 1, price: 0 }];
  renderItemInputs();
  updatePreview();
});

$("historial-list").addEventListener("click", (e) => {
  if (e.target.dataset.load !== undefined) {
    loadQuote(Number(e.target.dataset.load));
  } else if (e.target.dataset.remove !== undefined) {
    const hist = getHistory();
    hist.splice(Number(e.target.dataset.remove), 1);
    localStorage.setItem(STORAGE_HISTORY, JSON.stringify(hist));
    renderHistory();
  }
});

// Inicialización
loadCompany();
$("cot-numero").value = nextQuoteNumber();
$("cot-fecha").value = todayISO();
$("cot-notas").value =
  "Forma de pago: 50% de anticipo y 50% contra entrega.\nTiempo estimado de entrega: 5 días hábiles.";
renderItemInputs();
renderHistory();
updatePreview();
