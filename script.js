var configGlobal = {};
var productosGlobal = [];
var carrito = [];
var slideIndex = 0;
var sessionUser = null;
let scriptUrl = ""; // <--- PIEZA CLAVE: Se llenará automáticamente

const API_URL = "https://script.google.com/macros/s/AKfycbz4tyWIFGtnbdhoyBQg5ngicVxHrF88rUdNCaoG0o85G5Uf00WpiAC38OrTH3__RWa2LQ/exec";

async function ejecutarEnServidor(action, data = null) {
    const url = `${API_URL}?action=${action}`;
    const options = {
        method: data ? "POST" : "GET",
        mode: "cors"
    };
    if (data) {
        options.body = JSON.stringify(data);
        // Usamos text/plain para evitar problemas de CORS en navegadores
        options.headers = { "Content-Type": "text/plain;charset=utf-8" };
    }
    try {
        const response = await fetch(url, options);
        return await response.json();
    } catch (error) {
        console.error("Error en conexión con el servidor:", error);
        throw error;
    }
}
/**
 * INICIALIZACIÓN DEL SISTEMA
 */
document.addEventListener('DOMContentLoaded', async function() {
  console.log("Iniciando Secuencia de Despegue Escalonado...");

  try {
    // 1. CARGA MASIVA AL SERVIDOR
    const data = await ejecutarEnServidor("getInitialData");

    // 2. PRIORIDAD 1 (0 ms): Configuración, Anuncio y Redes
    configGlobal = data.config;
    aplicarEstilosDinamicos(configGlobal);
    renderSocialIcons(); // FOCUS: Conectamos la función evolucionada correcta
    if (typeof verificarAnuncio === "function") verificarAnuncio();

    // 3. PRIORIDAD 2 (400 ms): Slider y Auspiciadores (Estética)
    setTimeout(() => {
      const sectionAuspi = document.getElementById('auspiciadores-section');
      const contentAuspi = document.getElementById('marquee-content');
      if (data.auspiciadores && data.auspiciadores.length > 0 && sectionAuspi && contentAuspi) {
        sectionAuspi.style.display = 'block';
        let logosHtml = data.auspiciadores.map(a => `<img src="${a.logo}" alt="${a.nombre}" title="${a.nombre}" onerror="this.style.display='none'">`).join('');
        contentAuspi.innerHTML = (data.auspiciadores.length > 5) ? logosHtml + logosHtml : logosHtml;
        if (data.auspiciadores.length > 5) contentAuspi.classList.add('scrolling');
      }

      const containerSlider = document.getElementById('hero-slider');
      if (data.destacados && data.destacados.length > 0 && containerSlider) {
        containerSlider.innerHTML = data.destacados.map((s, i) => `
          <div class="slide ${i === 0 ? 'active' : ''}">
            <img src="${s.img}" class="img-slide" alt="${s.nombre}" onerror="this.src='https://i.postimg.cc/hj6mws46/Logoew.png'">
            <div class="slide-content">
              <h3 class="amber" style="margin: 0; font-size: 0.9rem; letter-spacing: 2px;">${s.titulo}</h3>
              <h2 style="font-family: var(--font-brand); font-size: 1.8rem; color: white; margin: 5px 0 15px 0; text-shadow: 0 0 10px rgba(255,255,255,0.3);">${s.nombre}</h2>
              <p>${s.desc}</p>
              <div class="price-display" style="color:var(--cian); font-weight:bold; font-size:1.3rem; margin-bottom:15px;">
                $${Number(s.precio).toLocaleString('es-CL')}
              </div>
              <button class="btn-banner-buy" onclick="abrirDetalle('${s.sku}')">
                VER DETALLES <i class="fas fa-eye"></i>
              </button>
            </div>
          </div>
        `).join('') + '<button class="slider-prev" onclick="cambiarSlide(-1)">&#10094;</button><button class="slider-next" onclick="cambiarSlide(1)">&#10095;</button>';
        if (typeof iniciarAnimacionSlider === "function") iniciarAnimacionSlider();
      }
    }, 400);

    // 4. PRIORIDAD 3 (800 ms): Catálogo Completo y Filtros
    setTimeout(() => {
      productosGlobal = data.productos;
      const loadingMsg = document.getElementById('loading-msg');
      if(loadingMsg) loadingMsg.remove();
      if (typeof renderProductos === "function") renderProductos(productosGlobal);
      if (typeof generarMenuCategorias === "function") generarMenuCategorias(productosGlobal);

    // FOCUS: Sensor de enlaces desde la Link Page
      const params = new URLSearchParams(window.location.search);
      if (params.get('cat')) { filtrarPorCat(params.get('cat')); }
      if (params.get('modal') === 'ubicacion') {
          const modUbic = document.getElementById("modal-ubicacion");
          if (modUbic) modUbic.style.display = "flex";
      }
      
      console.log("Nave 100% Desplegada y Operativa.");
    }, 800);

  } catch (error) {
    console.error("Falla en la carga inicial:", error);
  }
});

/**
 * MOTOR DE BÚSQUEDA Y FILTRADO DINÁMICO
 */
function filtrar() {
  const term = document.getElementById('main-search').value.toLowerCase();
  const slider = document.getElementById('hero-slider');
  const searchInput = document.getElementById('main-search');
  
  if (slider && term.length > 0) slider.style.display = 'none';

  // FOCUS: Contenedor de Búsqueda Predictiva Rápida
  let predictivo = document.getElementById('search-predictive');
  if(!predictivo) {
      predictivo = document.createElement('div');
      predictivo.id = 'search-predictive';
      // FOCUS: Añadimos padding-bottom para el teclado y scroll táctil nativo
      predictivo.style.cssText = 'position:absolute; top:100%; left:0; width:100%; background:var(--bg-space); border:1px solid var(--cian); border-radius:15px; margin-top:5px; max-height:350px; overflow-y:auto; -webkit-overflow-scrolling:touch; padding-bottom:60px; z-index:99999; display:none; box-shadow:0 15px 35px rgba(0,0,0,0.8); backdrop-filter:blur(10px);';
      searchInput.parentNode.appendChild(predictivo);
  }

  if(term.length < 2) {
      predictivo.style.display = 'none';
      renderProductos(productosGlobal); 
      return;
  }

  const filtrados = productosGlobal.filter(function(p) {
    return (
      p.NOMBRE.toString().toLowerCase().includes(term) || 
      p.MARCA.toString().toLowerCase().includes(term) || 
      p.CATEGORIA.toString().toLowerCase().includes(term)
    );
  });

  if(filtrados.length > 0) {
      predictivo.innerHTML = filtrados.slice(0, 5).map(p => {
        const imgUrl = Array.isArray(p.IMAGEN_URL) ? p.IMAGEN_URL[0] : (p.IMAGEN_URL || 'https://i.postimg.cc/hj6mws46/Logoew.png');
        return `
        <div onclick="abrirDetalle('${p.SKU}'); document.getElementById('search-predictive').style.display='none'; document.getElementById('main-search').value='';" style="display:flex; align-items:center; gap:12px; padding:12px 15px; border-bottom:1px solid rgba(255,255,255,0.05); cursor:pointer; transition:0.3s;" onmouseover="this.style.background='rgba(0,255,255,0.1)'" onmouseout="this.style.background='transparent'">
            <img src="${imgUrl}" style="width:45px; height:45px; object-fit:contain; border-radius:5px; background:rgba(0,0,0,0.5);">
            <div style="flex:1;">
                <div style="font-size:0.75rem; color:white; font-weight:bold;">${p.NOMBRE}</div>
                <div style="font-size:0.6rem; color:var(--amber); font-family:var(--font-brand); letter-spacing:1px;">${p.CATEGORIA}</div>
            </div>
            <div style="font-size:0.85rem; color:var(--neon-green); font-weight:bold;">$${Number(p.PRECIO).toLocaleString('es-CL')}</div>
        </div>
        `}).join('') + `<div onclick="document.getElementById('search-predictive').style.display='none'" style="text-align:center; padding:12px; font-size:0.7rem; color:var(--cian); font-family:var(--font-brand); cursor:pointer; background:rgba(0,0,0,0.4);">VER RESULTADOS (${filtrados.length}) <i class="fas fa-arrow-down"></i></div>`;
      predictivo.style.display = 'block';
  } else {
      predictivo.innerHTML = '<div style="padding:20px; text-align:center; font-size:0.8rem; color:#888;">El radar no encontró coincidencias.</div>';
      predictivo.style.display = 'block';
  }
  renderProductos(filtrados);
}

// Cierra el buscador predictivo al hacer click fuera
document.addEventListener('click', (e) => {
    if(!e.target.closest('.search-container')) {
        const p = document.getElementById('search-predictive');
        if(p) p.style.display = 'none';
    }
});


/**
 * EVOLUCIÓN FOCUS: Generación Dual (Dropdown PC + Píldoras Móvil)
 */
function generarMenuCategorias(productos) {
  // Extraemos categorías únicas y evitamos celdas vacías
  const categorias = [...new Set(productos.map(p => p.CATEGORIA))].filter(c => c);
  
  const dropdown = document.getElementById('category-list');
  const catBar = document.getElementById('category-bar');
  
  if (!dropdown || !catBar) return;

  // 1. Llenar Dropdown Clásico (Para uso en Escritorio)
  let htmlDropdown = '<a href="#" onclick="filtrarPorCat(\'TODOS\', event)">VER TODO</a>';
  htmlDropdown += categorias.map(cat => 
    `<a href="#" onclick="filtrarPorCat('${cat}', event)">${cat.toUpperCase()}</a>`
  ).join('');
  dropdown.innerHTML = htmlDropdown;

  // 2. Llenar Barra Deslizable Táctil (Píldoras)
  let htmlPills = `<button class="cat-btn active" onclick="filtrarPorCat('TODOS', event, this)">TODO</button>`;
  htmlPills += categorias.map(cat => 
    `<button class="cat-btn" onclick="filtrarPorCat('${cat}', event, this)">${cat.toUpperCase()}</button>`
  ).join('');
  
  catBar.innerHTML = htmlPills;
  catBar.style.display = 'flex'; // Encendemos el radar visual
}

/**
 * EVOLUCIÓN FOCUS: Filtrado Inteligente con Feedback Visual
 */
function filtrarPorCat(cat, e, btnElement = null) {
  if (e) e.preventDefault();
  const slider = document.getElementById('hero-slider');
  
  // FOCUS: Registrar búsqueda de categoría
  registrarClicRadar('Categoría: ' + cat);

  if (slider) slider.style.display = 'none';
  if (btnElement) {
    document.querySelectorAll('.cat-btn').forEach(btn => btn.classList.remove('active'));
    btnElement.classList.add('active');
  } else if (cat === 'TODOS') {
    document.querySelectorAll('.cat-btn').forEach(btn => btn.classList.remove('active'));
    const primerBoton = document.querySelector('.cat-btn');
    if (primerBoton) primerBoton.classList.add('active');
  }

  if (cat === 'TODOS') {
    renderProductos(productosGlobal);
  } else {
    const filtrados = productosGlobal.filter(p => p.CATEGORIA === cat);
    renderProductos(filtrados);
  }
  
  document.getElementById('grid-productos').scrollIntoView({ behavior: 'smooth' });
}


// Función auxiliar para móviles (clic en la palabra Categorías)
function abrirCategorias() {
  const dropdown = document.querySelector('.dropdown-content');
  if (dropdown) {
    dropdown.style.display = (dropdown.style.display === 'block') ? 'none' : 'block';
  }
}

/**
 * MOTOR DE VITRINA Y MODAL DE DETALLES
 */
function renderProductos(lista) {
  const grid = document.getElementById('grid-productos');
  if (!grid) return;

  if (lista.length === 0) {
    grid.innerHTML = '<p class="no-results" style="grid-column: 1/-1; text-align:center; padding:50px; opacity:0.5;">No hay productos en esta órbita...</p>';
    return;
  }

  grid.innerHTML = lista.map(function(p) {
    const stockBajo = (Number(p.STOCK) < 5);
  // Extraer correctamente la imagen si es un array o string simple
  const imgUrl = Array.isArray(p.IMAGEN_URL) ? p.IMAGEN_URL[0] : (p.IMAGEN_URL || 'https://i.postimg.cc/hj6mws46/Logoew.png');

  // FOCUS: Etiqueta Dropshipping (48-72 Hrs)
  let badgeDropshipping = '';
  if (p.TIPO_LOGISTICA === 'DROPSHIPPING') {
      badgeDropshipping = `<div class="scarcity-label" style="background:var(--amber); color:black; top:15px; right:15px; left:auto;"><i class="fas fa-truck-fast"></i> 48-72 Hrs</div>`;
  }

  // FOCUS: Lógica de etiquetas de promoción
    let promoLabel = '';
    if (p.TIPO_PROMO === 'Descuento') {
        promoLabel = `<div class="scarcity-label" style="background:var(--amber); color:black; top:45px;">OFERTA</div>`;
    } else if (p.TIPO_PROMO === 'Regalo') {
        promoLabel = `<div class="scarcity-label" style="background:var(--cian); color:black; top:45px;">+ REGALO</div>`;
    }
   // FOCUS UX: Calculamos el precio real a mostrar
    let precioMostrar = (p.TIPO_PROMO === 'Descuento' && p.DETALLE_PROMO) ? (Number(p.PRECIO) - Number(p.DETALLE_PROMO)) : Number(p.PRECIO);

    return `
      <div class="product-card" onclick="abrirDetalle('${p.SKU}')">
        ${stockBajo ? '<div class="scarcity-label">STOCK CRÍTICO</div>' : ''}
        ${promoLabel}
        ${badgeDropshipping}
        <div style="position: relative;">
          <img src="${imgUrl}" loading="lazy" referrerpolicy="no-referrer" alt="${p.NOMBRE}" onerror="this.src='https://i.postimg.cc/hj6mws46/Logoew.png'">
          <button class="btn-quick-add" onclick="event.stopPropagation(); agregarAlCarrito('${p.SKU}')" title="Añadir rápido">
            <i class="fas fa-cart-plus"></i>
          </button>
        </div>
        <div class="more-info-btn">MÁS INFO</div>
        <div style="padding:15px; text-align:center;">
          <small style="color:var(--amber); font-weight:bold; letter-spacing: 1px;">${p.MARCA}</small>
          <div style="font-family: var(--font-brand); font-size: 1.1rem; color: var(--cian); font-weight: bold; margin: 8px 0;">
            ${(precioMostrar <= 0 || p.ESTADO === 'AFILIADO') ? 
              `<span style="font-size: 0.85rem; color: var(--amber); cursor: pointer;"><i class="fas fa-external-link-alt"></i> Consulta el valor Aquí</span>` : 
              '$' + precioMostrar.toLocaleString('es-CL')}
          </div>
          <div style="font-size:0.85rem; font-weight:600; color:white; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; height: 38px;">${p.NOMBRE}</div>
        </div>
      </div>
    `;
  }).join('');
}

let currentImgIndex = 0;
let currentImages = [];

function abrirDetalle(sku) {
    const p = productosGlobal.find(item => String(item.SKU).trim() === String(sku).trim());
    if (!p) return;

    registrarInteresRadar(sku); // Activamos radar de favoritos
    registrarClicRadar('Ver Producto: ' + sku);
    
    // Preparar imágenes
    currentImages = Array.isArray(p.IMAGEN_URL) ? p.IMAGEN_URL : [p.IMAGEN_URL];
    currentImgIndex = 0;

    const detalleBody = document.getElementById('detalle-body');
    const modal = document.getElementById('modal-detalle');

    // Construcción del cuerpo (Scrollable)
    detalleBody.innerHTML = `
        <div class="carousel-container">
            <img src="${currentImages[0]}" id="img-main-detail" class="carousel-img" referrerpolicy="no-referrer">
            ${currentImages.length > 1 ? `
                <button class="nav-btn prev" onclick="changeImg(-1)">&#10094;</button>
                <button class="nav-btn next" onclick="changeImg(1)">&#10095;</button>
            ` : ''}
        </div>

        <h2 class="cian" style="margin-bottom:5px;">${p.NOMBRE}</h2>
<p style="color:var(--amber); font-weight:bold; font-size:1.2rem; margin-bottom:15px;">
${(p.TIPO_PROMO === 'Descuento' && p.DETALLE_PROMO) ? 
    `<span class="precio-old" style="text-decoration:line-through; color:#888; font-size:0.9rem; margin-right:10px;">$${Number(p.PRECIO).toLocaleString('es-CL')}</span>
     <span class="precio-promo">$${(Number(p.PRECIO) - Number(p.DETALLE_PROMO)).toLocaleString('es-CL')}</span>` : 
    `<span class="precio-promo">$${Number(p.PRECIO).toLocaleString('es-CL')}</span>`
}
</p>
${p.TIPO_PROMO === 'Regalo' ? `<p style="color:var(--cian); font-size:0.8rem; margin-top:-10px; margin-bottom:15px;"><i class="fas fa-gift"></i> Incluye regalo por tu compra</p>` : ''}
${p.TIPO_PROMO === 'Volumen' && p.DETALLE_PROMO ? 
    `<div style="background: rgba(241, 196, 15, 0.1); border: 1px dashed var(--amber); color: var(--amber); padding: 10px; border-radius: 5px; font-size: 0.75rem; margin-top: -5px; margin-bottom: 15px;">
        <strong style="display:block; margin-bottom:5px;"><i class="fas fa-tags"></i> PRECIO MAYORISTA AUTOMÁTICO:</strong>
        ${p.DETALLE_PROMO.split(',').map(u => `Si llevas <b>${u.split(':')[0]}</b> te quedan a <b>$${Number(u.split(':')[1] / u.split(':')[0]).toLocaleString('es-CL')}</b> c/u`).join('<br>')}
    </div>` : ''}

        <div class="variantes-container" style="margin-bottom:20px;">
            ${crearSelectorVariante('SABOR', p.SABOR)}
            ${crearSelectorVariante('COLOR', p.COLOR)}${crearSelectorVariante('TAMAÑO', p.TAMANO)}
        </div>

        ${p.TIPO_LOGISTICA === 'DROPSHIPPING' ? `
        <div style="background:rgba(241, 196, 15, 0.05); border:1px dashed var(--amber); padding:12px; border-radius:8px; margin-bottom:20px;">
            <p style="color:var(--amber); font-size:0.75rem; margin:0; font-weight:bold;"><i class="fas fa-truck-fast"></i> DESPACHO EXCLUSIVO A DOMICILIO</p>
            <p style="color:#ccc; font-size:0.7rem; margin:5px 0 0 0; line-height:1.4;">Este es un artículo especial. Se enviará de forma segura a tu puerta vía <b>BlueExpress</b>. Tiempo estimado de vuelo: <b>48 a 72 horas hábiles</b>.</p>
        </div>
        ` : ''}

        <div style="background: rgba(255,255,255,0.03); padding: 15px; border-radius: 10px; border-left: 3px solid var(--cian); margin-top: 15px; margin-bottom: 20px;">
            <p class="nave-text" style="text-align:left; line-height:1.6; font-size:0.85rem; white-space: pre-line; margin: 0; color: #ddd;">
                ${p.DESCRIPCION}
            </p>
        </div>
    `;

    // Inyección del Footer Fijo (Donde está el botón)
    // Borramos cualquier footer previo para no duplicar
    const oldFooter = modal.querySelector('.modal-footer-fixed');
    if (oldFooter) oldFooter.remove();

    const footer = document.createElement('div');
    footer.className = 'modal-footer-fixed';
    if (p.ESTADO === 'AFILIADO') {
        const urlDestino = p.DETALLE_PROMO || '#';
        footer.innerHTML = `
            <button class="btn-checkout" onclick="window.open('${urlDestino}', '_blank')" style="width:100%; margin:0; background: var(--amber); color: black;">
                VER OFERTA OFICIAL <i class="fas fa-external-link-alt"></i>
            </button>`;
    } else {
        footer.innerHTML = `
            <button class="btn-checkout" onclick="agregarConVariantes('${p.SKU}')" style="width:100%; margin:0;">
                AÑADIR A CARRO
            </button>`;
    }
    modal.querySelector('.modal-content').appendChild(footer);

    modal.style.display = "flex";
}

// Función auxiliar para crear los Selects
function crearSelectorVariante(label, datos) {
    if (!datos || datos.trim() === "") return "";
    const opciones = datos.split(',');
    return `
        <div style="margin-bottom:12px;">
            <label style="font-size:0.65rem; color:#888; display:block; margin-bottom:6px; font-weight:bold;">${label}</label>
            <select id="var-${label.toLowerCase()}" class="nave-input" style="margin-bottom:0; font-size:0.9rem; height:auto; padding: 12px 35px 12px 15px; cursor:pointer;">
                ${opciones.map(opt => `<option value="${opt.trim()}">${opt.trim()}</option>`).join('')}
            </select>
        </div>
    `;
}

// Navegación de imágenes
function changeImg(dir) {
    currentImgIndex += dir;
    if (currentImgIndex < 0) currentImgIndex = currentImages.length - 1;
    if (currentImgIndex >= currentImages.length) currentImgIndex = 0;
    document.getElementById('img-main-detail').src = currentImages[currentImgIndex];
}

function generarHTMLVariante(data, id) {
  if(!data || !data.includes(':')) return '';
  const [titulo, opciones] = data.split(':');
  const lista = opciones.split(',');
  return `
    <label style="font-size:0.7rem; color:#888;">${titulo.toUpperCase()}:</label>
    <select class="variant-select" id="var-${id}">
      ${lista.map(opt => `<option value="${opt.trim()}">${opt.trim()}</option>`).join('')}
    </select>
  `;
}

function registrarInteresRadar(sku) {
  let radar = JSON.parse(localStorage.getItem('weed_radar') || '[]');
  // Guardamos solo los últimos 5 SKUs vistos, sin repetir
  radar = [sku, ...radar.filter(s => s !== sku)].slice(0, 5);
  localStorage.setItem('weed_radar', JSON.stringify(radar));
}

/**
 * MOTOR DE CARRITO DE COMPRAS
 */
function toggleCart(e) {
  
  // 1. EL FRENO: Detiene la navegación hacia la página blanca (#)
  if (e && e.preventDefault) e.preventDefault();
  
  const drawer = document.getElementById('cart-drawer');
  if (drawer) {
    drawer.classList.toggle('active');
    console.log("Carrito activado/desactivado");
  } else {
    console.error("Error: No se encontró el contenedor cart-drawer");
  }
}

function agregarAlCarrito(sku, variantes = "") {
  const p = productosGlobal.find(function(x) { return x.SKU == sku; });
  
  // Seguro FOCUS: si no encuentra el producto, aborta para no romper la web
  if (!p) return;

  registrarClicRadar('Añadir Carro: ' + sku + ' - ' + p.NOMBRE); // FOCUS: Registro automático

  // FOCUS: Buscamos si ya existe el mismo producto CON LA MISMA VARIANTE exacta
  const itemExistente = carrito.find(function(item) { 
      return item.sku === sku && item.variantes === variantes; 
  });

  if (itemExistente) {
    itemExistente.cantidad++;
  } else {
    // Cálculo de precio real
    let precioFinal = (p.PRECIO_PROMO && Number(p.PRECIO_PROMO) > 0) ? Number(p.PRECIO_PROMO) : Number(p.PRECIO);
    if (p.TIPO_PROMO === 'Descuento' && p.DETALLE_PROMO) {
        precioFinal = Number(p.PRECIO) - Number(p.DETALLE_PROMO);
    }
    
    carrito.push({
      sku: p.SKU,
      nombre: p.NOMBRE + (variantes ? " [" + variantes + "]" : ""),
      variantes: variantes, 
      precio: precioFinal,
      cantidad: 1
    });

    if (p.TIPO_PROMO === 'Regalo' && p.DETALLE_PROMO) {
      const regalo = productosGlobal.find(function(it) { return it.SKU === p.DETALLE_PROMO; });
      if (regalo) {
        carrito.push({
          sku: regalo.SKU + "-REGALO",
          nombre: "REGALO: " + regalo.NOMBRE,
          variantes: "",
          precio: 0,
          cantidad: 1
        });
      }
    }
  }

  actualizarUI();
  cerrarModal();
  mostrarToast("+1 " + p.NOMBRE + " en el carro");
  if (navigator.vibrate) navigator.vibrate(50); // FOCUS: Neuro-estímulo táctil
}

function actualizarUI() {
  const totalItems = carrito.reduce(function(sum, item) { return sum + item.cantidad; }, 0);
  document.getElementById('cart-count').innerText = totalItems;
  
  const countBubble = document.getElementById('cart-count-bubble');
  if(countBubble) {
    countBubble.innerText = totalItems;
    countBubble.style.display = totalItems > 0 ? 'flex' : 'none';
  }
  
  // FOCUS: Primero calculamos el volumen y el ahorro, luego dibujamos el HTML
  actualizarTotalCarrito();
  renderCarrito();
}

function renderCarrito() {
  const container = document.getElementById('cart-items');
  if (carrito.length === 0) {
    container.innerHTML = '<p style="text-align:center; padding:40px; opacity:0.4;">Tu carro está vacío...</p>';
    return;
  }

  // FOCUS: Split Cart Logic (Separador Visual)
  const itemsNormal = [];
  const itemsDrop = [];

  carrito.forEach((item, index) => {
     const pData = productosGlobal.find(p => p.SKU === item.sku.replace("-REGALO", ""));
     const esDrop = pData && pData.TIPO_LOGISTICA === 'DROPSHIPPING';

     item.originalIndex = index; // Mantenemos el ID original para borrar/sumar

     if (esDrop) itemsDrop.push(item);
     else itemsNormal.push(item);
  });

  let htmlFinal = "";

  if (itemsNormal.length > 0) {
     htmlFinal += `<div style="background: rgba(46, 204, 113, 0.05); border-left: 3px solid var(--neon-green); padding: 5px 10px; margin-bottom: 10px; font-family: var(--font-brand); font-size: 0.75rem; color: var(--neon-green);">🛍️ DESPACHO TIENDA LOCAL</div>`;
     htmlFinal += generarHtmlItemsCarrito(itemsNormal);
  }

  if (itemsDrop.length > 0) {
     htmlFinal += `<div style="background: rgba(241, 196, 15, 0.05); border-left: 3px solid var(--amber); padding: 5px 10px; margin: 15px 0 10px 0; font-family: var(--font-brand); font-size: 0.75rem; color: var(--amber);">📦 DESPACHO BODEGA CENTRAL (Directo)</div>`;
     htmlFinal += generarHtmlItemsCarrito(itemsDrop);
  }

  container.innerHTML = htmlFinal;
}

function generarHtmlItemsCarrito(items) {
   return items.map(function(item) {
    let tachado = "";
    if (item.precioOriginal && item.precioOriginal > item.precio && !item.sku.includes("-REGALO")) {
        tachado = `<span style="text-decoration: line-through; color: #888; font-size: 0.7rem; margin-right: 5px;">$${item.precioOriginal.toLocaleString('es-CL')}</span>`;
    }

    let subInfo = `<small style="color:var(--cian);">${tachado}$${item.precio.toLocaleString('es-CL')}</small>`;
    if(item.sku.includes("-REGALO")) subInfo = `<small style="color:var(--neon-green);"><i class="fas fa-gift"></i> GRATIS</small>`;

    return `
      <div class="cart-item">
        <div style="flex:1;">
          <div style="font-weight:600; font-size:0.85rem; color:white;">${item.nombre}</div>
          ${subInfo}
        </div>
        <div class="cart-item-actions" style="display:flex; align-items:center; gap:8px;">
          <button class="btn-qty" onclick="cambiarCantidad(${item.originalIndex}, -1)">-</button>
          <span style="font-size:0.8rem; font-weight:bold; min-width:15px; text-align:center; color:white;">${item.cantidad}</span>
          <button class="btn-qty" onclick="cambiarCantidad(${item.originalIndex}, 1)">+</button>
          <button class="btn-del" onclick="eliminarDelCarrito(${item.originalIndex})"><i class="fas fa-trash-alt"></i></button>
        </div>
      </div>
    `;
  }).join('');
}

function cambiarCantidad(index, delta) {
  carrito[index].cantidad += delta;
  if (carrito[index].cantidad <= 0) {
    eliminarDelCarrito(index);
  } else {
    actualizarUI();
  }
}

function eliminarDelCarrito(index) {
  carrito.splice(index, 1);
  actualizarUI();
}

function actualizarTotalCarrito() {
  let subtotalGlobal = 0;
  let subtotalNormal = 0;
  let subtotalDrop = 0;
  let totalOriginal = 0;

  // 1. Recálculo separando por logística
  carrito.forEach(item => {
      const pData = productosGlobal.find(p => p.SKU === item.sku.replace("-REGALO", ""));
      const esDrop = pData && pData.TIPO_LOGISTICA === 'DROPSHIPPING';

      let precioBase = pData ? Number(pData.PRECIO) : 0;
      item.precioOriginal = precioBase; 
      let precioCalculado = precioBase;

      const promoType = pData ? String(pData.TIPO_PROMO || '').trim().toUpperCase() : '';
      if (promoType === 'DESCUENTO' && pData.DETALLE_PROMO) {
          precioCalculado = precioBase - Number(pData.DETALLE_PROMO);
      } else if (promoType === 'VOLUMEN' && pData.DETALLE_PROMO) {
          const umbrales = String(pData.DETALLE_PROMO).split(',').map(u => {
              const partes = u.split(':');
              return { cant: parseInt(partes[0]), precioTotal: parseInt(partes[1]) };
          }).sort((a,b) => b.cant - a.cant); 
          for(let u of umbrales) {
              if(item.cantidad >= u.cant) { precioCalculado = u.precioTotal / u.cant; break; }
          }
      }

      if(item.sku.includes("-REGALO")) precioCalculado = 0;
      item.precio = precioCalculado; 
      const subItems = (item.precio * item.cantidad);

      subtotalGlobal += subItems;
      totalOriginal += (precioBase * item.cantidad);

      if (esDrop) subtotalDrop += subItems;
      else subtotalNormal += subItems;
  });

  // 2. Motor de Descuento (Cupón proporcionado)
  let descuentoCupon = 0;
  if (miCuponValidado && miCuponValidado.pct > 0) {
      if (miCuponValidado.sku === "TODOS" || !miCuponValidado.sku) {
          descuentoCupon = subtotalGlobal * (miCuponValidado.pct / 100);
          subtotalNormal -= (subtotalNormal * (miCuponValidado.pct / 100));
          subtotalDrop -= (subtotalDrop * (miCuponValidado.pct / 100));
      } else {
          carrito.forEach(item => {
              if (item.sku.startsWith(miCuponValidado.sku)) {
                  const descItem = (item.precio * item.cantidad) * (miCuponValidado.pct / 100);
                  descuentoCupon += descItem;
                  const pData = productosGlobal.find(p => p.SKU === item.sku.replace("-REGALO", ""));
                  if (pData && pData.TIPO_LOGISTICA === 'DROPSHIPPING') subtotalDrop -= descItem;
                  else subtotalNormal -= descItem;
              }
          });
      }
      subtotalGlobal -= Math.round(descuentoCupon);
  }

  let ahorroFinal = Math.max(0, totalOriginal - subtotalGlobal);

  const necesitaEnvio = document.getElementById('chk-envio') ? document.getElementById('chk-envio').checked : false;
  let costoEnvio = necesitaEnvio ? Number(configGlobal['COSTO_ENVIO'] || 3500) : 0;

  const boxDireccion = document.getElementById('box-direccion');
  if(boxDireccion) boxDireccion.style.display = necesitaEnvio ? 'block' : 'none';

  // 3. GAMIFICACIÓN DUAL DE ENVÍO GRATIS
  const envioGratisActivo = configGlobal['ENVIO_GRATIS_ACTIVO'] === 'true';
  const metaNormal = Number(configGlobal['ENVIO_GRATIS_META_NORMAL'] || 0);
  const metaDrop = Number(configGlobal['ENVIO_GRATIS_META_DROP'] || 0);

  let msjProgreso = document.getElementById('cart-progress-bar-dual');
  if(!msjProgreso) {
      const headerCart = document.querySelector('.cart-header');
      if(headerCart) {
          headerCart.insertAdjacentHTML('afterend', `<div id="cart-progress-bar-dual" style="margin-bottom: 15px;"></div>`);
          msjProgreso = document.getElementById('cart-progress-bar-dual');
      }
  }

  if (envioGratisActivo && msjProgreso) {
      let htmlBarras = '';
      let cobraEnvio = false;

      // Barra 1: NORMAL
      if (subtotalNormal > 0 && metaNormal > 0) {
          let pctNormal = (subtotalNormal / metaNormal) * 100;
          if (pctNormal >= 100) {
              htmlBarras += crearHtmlBarra("Tienda Local", "¡ENVÍO GRATIS! 🚀", 100, "var(--neon-green)");
          } else {
              cobraEnvio = true;
              htmlBarras += crearHtmlBarra("Tienda Local", `Faltan $${Math.round(metaNormal - subtotalNormal).toLocaleString('es-CL')}`, pctNormal, "var(--cian)");
          }
      } else if (subtotalNormal > 0) cobraEnvio = true;

      // Barra 2: DROPSHIPPING
      if (subtotalDrop > 0 && metaDrop > 0) {
          let pctDrop = (subtotalDrop / metaDrop) * 100;
          if (pctDrop >= 100) {
              htmlBarras += crearHtmlBarra("Bodega Central", "¡ENVÍO GRATIS! 🚀", 100, "var(--neon-green)");
          } else {
              cobraEnvio = true;
              htmlBarras += crearHtmlBarra("Bodega Central", `Faltan $${Math.round(metaDrop - subtotalDrop).toLocaleString('es-CL')}`, pctDrop, "var(--amber)");
          }
      } else if (subtotalDrop > 0) cobraEnvio = true;

      msjProgreso.innerHTML = htmlBarras;
      msjProgreso.style.display = htmlBarras ? 'block' : 'none';

      // Si hay barras, y NINGUNA sección activa se quedó corta de meta, envío es $0
      if (necesitaEnvio && !cobraEnvio && htmlBarras !== '') costoEnvio = 0;
  } else {
      if(msjProgreso) msjProgreso.style.display = 'none';
  }

  // 4. Etiqueta de Ahorro
  let msjAhorro = document.getElementById('cart-ahorro-label');
  if(!msjAhorro) {
      const totalBox = document.querySelector('.cart-total-box');
      if(totalBox) {
          totalBox.insertAdjacentHTML('beforebegin', `<div id="cart-ahorro-label" style="text-align: right; color: var(--neon-green); font-size: 0.85rem; font-family: var(--font-brand); margin-bottom: 5px; display: none;"></div>`);
          msjAhorro = document.getElementById('cart-ahorro-label');
      }
  }
  if(msjAhorro) msjAhorro.style.display = (ahorroFinal > 0) ? 'block' : 'none';
  if(msjAhorro && ahorroFinal > 0) msjAhorro.innerHTML = `<i class="fas fa-tags"></i> HAS AHORRADO: $${ahorroFinal.toLocaleString('es-CL')}`;

  document.getElementById('cart-total-value').innerText = '$' + (subtotalGlobal + costoEnvio).toLocaleString('es-CL');
}

function crearHtmlBarra(titulo, texto, pct, color) {
    return `
    <div style="background: rgba(255,255,255,0.03); border-radius: 8px; padding: 10px; margin-top: 10px; border: 1px solid rgba(255,255,255,0.05);">
        <div style="display:flex; justify-content:space-between; font-size: 0.65rem; color: #ccc; margin-bottom: 5px; font-family: var(--font-brand);">
            <span>${titulo}</span>
            <strong style="color:${color};">${texto}</strong>
        </div>
        <div style="width: 100%; height: 6px; background: #111; border-radius: 5px; overflow: hidden;">
            <div style="height: 100%; background: ${color}; width: ${pct}%; transition: width 0.6s ease; box-shadow: ${pct >= 100 ? '0 0 10px '+color : 'none'};"></div>
        </div>
    </div>`;
}

function vaciarCarrito() {
    carrito = [];
    actualizarUI();
    console.log("Órbita despejada: Carrito vaciado con éxito.");
}

async function procesarCompra() {
  if (carrito.length === 0) return;
  localStorage.setItem('weed_last_cart', JSON.stringify(carrito));

  const chkEdad = document.getElementById('chk-mayor-edad');
  if(chkEdad && !chkEdad.checked) {
      mostrarToast("Debes confirmar que eres mayor de 18 años.");
      return;
  }

  const btn = document.querySelector('.btn-checkout');
  const originalText = btn.innerHTML;
  btn.innerText = "PREPARANDO DESPEGUE...";
  btn.disabled = true;

  const necesitaEnvio = document.getElementById('chk-envio').checked;
  const subtotal = calcularSubtotal(); 
  let costoEnvioFinal = 0; 

  // Leer el costo exacto final cobrado en pantalla
  const valorTotalDOM = document.getElementById('cart-total-value').innerText.replace('$', '').replace(/\./g, '');
  const totalPantalla = parseInt(valorTotalDOM);
  if(!isNaN(totalPantalla)) {
      costoEnvioFinal = totalPantalla - subtotal;
      if(costoEnvioFinal < 0) costoEnvioFinal = 0;
  }

  let direccionFinal = "Retiro en Local";
  let comunaFinal = "";
  let telefonoFinal = "";

  if (necesitaEnvio) {
      const region = document.getElementById('region-envio') ? document.getElementById('region-envio').value : "";
      const comuna = document.getElementById('comuna-envio') ? document.getElementById('comuna-envio').value : "";
      const calle = document.getElementById('direccion-envio') ? document.getElementById('direccion-envio').value.trim() : "";
      const tel = document.getElementById('telefono-envio') ? document.getElementById('telefono-envio').value.trim() : "";

      if (!region || !comuna || !calle || !tel) {
          mostrarToast("Faltan datos logísticos (Región, Comuna, Calle o Teléfono).");
          btn.innerHTML = originalText;
          btn.disabled = false;
          return;
      }
      direccionFinal = `${calle}, ${comuna}, ${region}`;
      comunaFinal = comuna;
      telefonoFinal = tel;
  }

  let tieneDropshipping = false;
  for (let item of carrito) {
      const pData = productosGlobal.find(p => p.SKU === item.sku.replace("-REGALO", ""));
      if (pData && pData.TIPO_LOGISTICA === 'DROPSHIPPING') {
          tieneDropshipping = true;
          break;
      }
  }

  if (tieneDropshipping && !necesitaEnvio) {
      mostrarToast("⚠️ Tu carrito incluye artículos de despacho directo. Activa el envío a domicilio e ingresa tus datos completos.");
      btn.innerHTML = originalText;
      btn.disabled = false;
      return;
  }

  const pedido = {
    nombreCliente: sessionUser ? sessionUser.nombre : "Cliente Web",
    email: sessionUser ? sessionUser.email : "N/A",
    telefono: telefonoFinal, // <--- INYECTADO PARA ENVIA Y BLUE
    resumenProductos: carrito.map(i => i.nombre + " (x" + i.cantidad + ")").join(', '),
    items: carrito,
    subtotal: subtotal,
    necesitaEnvio: necesitaEnvio,
    totalFinal: subtotal + costoEnvioFinal,
    direccion: direccionFinal,
    comuna: comunaFinal,
    metodoPago: "mercadopago",
    cuponActivo: miCuponValidado ? miCuponValidado.codigo : null
  };

  try {
    // FOCUS: Si es el código secreto del Admin, enviamos al servidor de Efectivo
    // FOCUS: Si es el código secreto del Admin (ADMINWEED)
    if(miCuponValidado && (miCuponValidado.codigo === 'ADMINWEED' || miCuponValidado.especial === 'EFECTIVO')) {
        const res = await ejecutarEnServidor("registrarVentaEfectivoDirecta", pedido);
        if(res.success) {
            vaciarCarrito();
            mostrarToast("VENTA EN EFECTIVO REGISTRADA CON ÉXITO");
            setTimeout(() => { 
                window.location.href = "exito.html?payment_id=EFECTIVO_PRESENCIAL&external_reference=" + res.id; 
            }, 1000);
        } else { 
            throw new Error(res.msg || "Error al registrar venta en efectivo.");
        }
        return;
    }
    // Ruta Normal: MercadoPago
    const res = await ejecutarEnServidor("pagar", pedido);
    if(res.success) {
      mostrarToast("Redirigiendo a pago seguro...");
      window.location.href = res.init_point;
    } else {
      mostrarToast("Error: " + res.msg);
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  } catch(err) {
    mostrarToast("Falla de conexión: " + err.message);
    btn.innerHTML = originalText;
    btn.disabled = false;
  }
}

function irWhatsApp() {
  registrarClicRadar('Clic Botón WhatsApp Flotante');
  const num = (configGlobal['WHATSAPP_ADMIN'] || configGlobal['WHATSAPP'] || '56984569569').toString().replace(/\D/g, '');
  const url = 'https://wa.me/' + num + '?text=' + encodeURIComponent('Hola Espacio Weed, necesito información sobre sus productos.');
  
  // FOCUS: Abrir en pestaña nueva/App de WhatsApp sin cerrar la tienda
  const win = window.open(url, '_blank');
  if (win) win.focus();
}

// CONTROL DEL SLIDER (Navegación y Automático)
var sliderInterval; // Variable para detener el auto-play al hacer clic

function iniciarAnimacionSlider() {
  const slides = document.querySelectorAll('.slide');
  if (slides.length <= 1) return;
  
  // Reiniciamos el auto-play
  if(sliderInterval) clearInterval(sliderInterval);
  sliderInterval = setInterval(function() {
    cambiarSlide(1); // Avanzar automáticamente cada 5 seg
  }, 5000);
}

function cambiarSlide(delta) {
  const slides = document.querySelectorAll('.slide');
  if (slides.length <= 1) return;

  // Ocultamos la slide actual
  slides[slideIndex].classList.remove('active');
  
  // Calculamos el nuevo índice (cíclico: si llega al final, vuelve al inicio)
  slideIndex = (slideIndex + delta + slides.length) % slides.length;
  
  // Mostramos la nueva slide
  slides[slideIndex].classList.add('active');
  
  // Neuro-Marketing: Si el usuario interactúa, reiniciamos el temporizador para no interrumpir su lectura.
  reiniciarTemporizadorSlider();
}

function reiniciarTemporizadorSlider() {
  clearInterval(sliderInterval);
  sliderInterval = setInterval(function() {
    cambiarSlide(1);
  }, 8000); // Damos un poco más de tiempo (8s) tras la interacción.
}

function mostrarToast(msj) {
  const t = document.getElementById('toast');
  if(!t) return;
  t.innerText = msj;
  t.classList.add('show');
  setTimeout(function() { t.classList.remove('show'); }, 3000);
}

function cerrarModal() { document.getElementById('modal-detalle').style.display = 'none'; }
/**
 * MOTOR DE LA COMUNIDAD: CONTROL DE ACCESO
 * Evolución: Gestión de vistas de Login, Registro y Recuperación.
 */
/**
 * FUNCIÓN: MOSTRAR ACCESO INTELIGENTE
 * Decide si mostrar el Login o el Dashboard según el estado de la sesión.
 */
function mostrarAcceso(e) {
    if (e) e.preventDefault();
    
    const portal = document.getElementById('comunidad-portal');
    if (!portal) return console.error("Error: Portal de comunidad no encontrado.");

    portal.style.display = 'flex';

    // EL SENSOR: Si ya hay sesión, saltamos directo al Dashboard
    if (sessionUser) {
        console.log("Usuario detectado. Abriendo Dashboard directamente...");
        cargarDashboard(); 
    } else {
        console.log("Navegante anónimo. Abriendo Login...");
        cambiarVistaComunidad('login');
    }
}

function cerrarComunidad() {
    const portal = document.getElementById('comunidad-portal');
    if(portal) portal.style.display = 'none';
}

// Cierre táctil: si el usuario hace clic fuera de la tarjeta, vuelve a la expedición
window.onclick = function(event) {
    const portal = document.getElementById('comunidad-portal');
    const modal = document.getElementById('modal-detalle');
    
    if (event.target == portal) cerrarComunidad();
    if (event.target == modal) cerrarModal();
}

/**
 * FUNCIÓN QUIRÚRGICA: VOLVER AL INICIO
 * Propósito: Limpiar filtros, buscador y restaurar el Hero-Slider.
 */
function volverInicio(e) {
    // 1. Freno de seguridad: evita que el enlace '#' intente navegar
    if (e) e.preventDefault();

    console.log("Reseteando órbita: Volviendo al estado inicial...");

    // 2. Restaurar el Hero-Slider (Destacados)
    const slider = document.getElementById('hero-slider');
    if (slider) {
        slider.style.display = 'flex';
        // Reiniciamos la animación por si estaba pausada
        iniciarAnimacionSlider();
    }

    // 3. Limpiar el cuadro de búsqueda
    const searchInput = document.getElementById('main-search');
    if (searchInput) {
        searchInput.value = '';
    }

    // 4. Renderizar la vitrina completa con todos los productos
    if (productosGlobal && productosGlobal.length > 0) {
        renderProductos(productosGlobal);
    }

    // 5. Feedback visual: subida suave a la cima de la expedición
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });

    // 6. Notificación sutil al usuario
    mostrarToast("¡De vuelta a la base!");
}

async function ejecutarLogin() {
  // FOCUS: Escudo Anti-Bot
  if (document.getElementById('trampa-bot-login').value !== "") return;

  const email = document.getElementById('login-email').value;
  const pass = document.getElementById('login-pass').value;

  if (!email || !pass) return mostrarToast("Ingresa tus coordenadas de acceso.");

  mostrarToast("Verificando coordenadas...");

  try {
    const res = await ejecutarEnServidor("login", { email: email, pass: pass });
    if(res.success) {
      sessionUser = res.user;
      localStorage.setItem('weed_session', JSON.stringify(res.user));
      cargarDashboard();
    } else {
      mostrarToast(res.msg);
    }
  } catch(e) {
    mostrarToast("Error de conexión al ingresar.");
  }
}

async function ejecutarRegistro() {
  if (document.getElementById('trampa-bot-registro').value !== "") return;
  if (!document.getElementById('reg-acepto-terminos').checked) {
      mostrarToast("Debes aceptar las políticas de privacidad para unirte.");
      return;
  }

  const datos = {
    nombre: document.getElementById('reg-nombre').value,
    email: document.getElementById('reg-email').value,
    pass: document.getElementById('reg-pass').value,
    passConf: document.getElementById('reg-pass-conf').value,
    pregunta: document.getElementById('reg-pregunta').value,
    respuesta: document.getElementById('reg-respuesta').value
  };

  if (!datos.nombre || !datos.email || !datos.pass) {
    return mostrarToast("Faltan datos en el radar.");
  }
  if(datos.pass !== datos.passConf) {
    return mostrarToast("Las claves no coinciden.");
  }

  // FOCUS: Registro de intento
  registrarClicRadar('Intento Registro: ' + datos.email);

  mostrarToast("Inyectando datos a la Comunidad...");

  try {
    const res = await ejecutarEnServidor("registrarUsuario", datos);
    mostrarToast(res.msg);
    if(res.success) {
      cambiarVistaComunidad('login');
    }
  } catch(e) {
    mostrarToast("Error de conexión al registrarte.");
  }
}

var sugIndex = 0;

async function cargarDashboard() {
  cambiarVistaComunidad('dashboard');

  // Sincronización de Identidad
  const linkAvatar = (sessionUser && sessionUser.avatar) ? sessionUser.avatar : 'https://api.dicebear.com/7.x/bottts-neutral/svg?seed=Space1';
  if (document.getElementById('user-avatar')) document.getElementById('user-avatar').src = linkAvatar;
  document.getElementById('user-name-display').innerText = sessionUser.nombre;

  // --- ESCÁNER DE RANGO ---
  const toolsGrid = document.querySelector('.tools-grid');
  if (sessionUser && sessionUser.rol === "Admin") {
    console.log("¡Rango Admin Detectado!");
    let btnAdmin = document.getElementById('btn-admin-portal');
    if(!btnAdmin) {
      // Botón 1: Admin
      btnAdmin = document.createElement('button');
      btnAdmin.id = 'btn-admin-portal';
      btnAdmin.className = 'tool-btn';
      btnAdmin.style.borderColor = 'var(--amber)';
      btnAdmin.style.color = 'var(--amber)';
      btnAdmin.innerHTML = '<i class="fas fa-user-shield"></i> PANEL ADMIN';
      btnAdmin.onclick = function() { window.open("admin.html", "_blank"); };
      toolsGrid.appendChild(btnAdmin);

      // Botón 2: Inventario Directo
      let btnInv = document.createElement('button');
      btnInv.id = 'btn-admin-inventario';
      btnInv.className = 'tool-btn';
      btnInv.style.borderColor = 'var(--neon-green)';
      btnInv.style.color = 'var(--neon-green)';
      btnInv.innerHTML = '<i class="fas fa-box"></i> INVENTARIO';
      btnInv.onclick = function() { window.open("admin.html?tab=productos_manager", "_blank"); };
      toolsGrid.appendChild(btnInv);
    }
  }

  // --- LÓGICA DE RADAR VS SUGERENCIAS (MANTENIDA) ---
  const radarSkus = JSON.parse(localStorage.getItem('weed_radar') || '[]');
  const titulo = document.getElementById('titulo-sugerencias');

  try {
    if (radarSkus.length > 0) {
      if(titulo) titulo.innerText = "CONTINUAR VIENDO...";
      const productosRadar = await ejecutarEnServidor("obtenerProductosPorLista", { skus: radarSkus });
      renderRadar(productosRadar);
    } else {
      if(titulo) titulo.innerText = "SUGERENCIAS PARA TI";
      const dataDash = await ejecutarEnServidor("getDashboardData", { email: sessionUser.email });
      renderSugerenciasDinamicas(dataDash);
    }
  } catch (err) {
    console.error("Falla de radar/sugerencias:", err);
  }
}

function iniciarAutoSugerencias(total) {
    setInterval(() => {
        sugIndex = (sugIndex + 1) % total;
        irASugerencia(sugIndex);
    }, 4000);
}

function irASugerencia(index) {
    sugIndex = index;
    document.querySelectorAll('.sugerencia-item').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.dot').forEach(el => el.classList.remove('active'));
    
    document.getElementById('sug-' + index).classList.add('active');
    document.querySelectorAll('.dot')[index].classList.add('active');
}

function cambiarVistaComunidad(vista, e) {
    if (e) e.preventDefault();

    // 1. APAGÓN TOTAL: Ocultamos todas las secciones posibles
    const secciones = ['login-section', 'registro-section', 'recuperar-section', 'dashboard-section', 'perfil-section', 'pagos-section', 'historial-section', 'buzon-section'];
    secciones.forEach(function(id) {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });

    // 2. ENCENDIDO ÚNICO: Mostramos solo la solicitada
    const destino = document.getElementById(vista + '-section');
    if (destino) {
        destino.style.display = 'block';
        console.log("Cambiando vista a: " + vista);
    } else {
        console.error("Error: No se encontró la sección " + vista + "-section");
    }

    if (vista === 'perfil') generarListaAvatares();
}

function generarListaAvatares() {
    const container = document.getElementById('avatar-list');
    if(!container) return;
    let html = '';
    for(let i=1; i<=20; i++) {
        const url = 'https://api.dicebear.com/7.x/bottts-neutral/svg?seed=Space' + i;
        html += '<img src="' + url + '" class="avatar-opt" onclick="seleccionarAvatar(\'' + url + '\')">';
    }
    container.innerHTML = html;
}

function logout() {
    localStorage.removeItem('weed_session');
    sessionUser = null;
    cambiarVistaComunidad('login');
    actualizarInterfazSesion();
}

/**
 * LÓGICA DE RECUPERACIÓN DE CONTRASEÑA
 */
async function buscarPregunta() {
  const email = document.getElementById('recover-email').value;
  if (!email) return mostrarToast("Ingresa un email para rastrear.");

  mostrarToast("Buscando explorador...");

  try {
    const res = await ejecutarEnServidor("obtenerPreguntaSeguridad", { email: email });
    if (res.success) {
      // Mostramos la pregunta y pasamos al paso 2
      document.getElementById('display-pregunta').innerText = "PREGUNTA: " + res.pregunta;
      document.getElementById('recover-step-1').style.display = 'none';
      document.getElementById('recover-step-2').style.display = 'block';
      mostrarToast("Pregunta encontrada.");
    } else {
      mostrarToast(res.msg);
    }
  } catch (err) {
    mostrarToast("Falla de conexión con la base de datos.");
  }
}

async function validarRespuesta() {
  const email = document.getElementById('recover-email').value;
  const respuesta = document.getElementById('recover-respuesta').value;

  if (!respuesta) return mostrarToast("Escribe la respuesta.");

  mostrarToast("Generando nuevas coordenadas...");

  try {
    const res = await ejecutarEnServidor("validarRespuestaSeguridad", { email: email, respuesta: respuesta });
    if (res.success) {
      // FEEDBACK MODERNO: Sin alerts feos
      mostrarToast("🚀 ¡Clave enviada con éxito! Revisa tu correo.");

      // Esperamos 3 segundos para que lea el mensaje y volvemos al login
      setTimeout(function() {
        cambiarVistaComunidad('login');
        // Limpiamos todo
        document.getElementById('recover-step-1').style.display = 'block';
        document.getElementById('recover-step-2').style.display = 'none';
        document.getElementById('recover-email').value = '';
        document.getElementById('recover-respuesta').value = '';
      }, 3000);
    } else {
      mostrarToast(res.msg);
    }
  } catch (err) {
    mostrarToast("Falla de validación en red.");
  }
}

/**
 * MOTOR DE PERFIL: CARGA Y AVATARES
 */
function abrirPerfil() {
    // Reemplaza dashboard por perfil
    cambiarVistaComunidad('perfil');
    
    if(sessionUser) {
        document.getElementById('edit-nombre').value = sessionUser.nombre;
        document.getElementById('edit-email').value = sessionUser.email;
        document.getElementById('edit-pregunta').value = sessionUser.pregunta || "¿Nombre de tu mascota?";
        document.getElementById('edit-respuesta').value = sessionUser.respuesta || "";
    }
}

function generarListaAvatares() {
    const container = document.getElementById('avatar-list');
    if (!container) return;
    
    let html = '';
    for (let i = 1; i <= 20; i++) {
        const url = 'https://api.dicebear.com/7.x/bottts-neutral/svg?seed=Space' + i;
        // Si es el que ya tiene el usuario, le ponemos borde neón
        const clase = (sessionUser.avatar === url) ? 'avatar-opt seleccionado' : 'avatar-opt';
        html += '<img src="' + url + '" class="' + clase + '" onclick="seleccionarAvatar(\'' + url + '\', event)">';
    }
    container.innerHTML = html;
}

function seleccionarAvatar(url) {
    // Feedback visual inmediato
    const todos = document.querySelectorAll('.avatar-opt');
    todos.forEach(img => img.style.borderColor = 'transparent');
    event.target.style.borderColor = 'var(--neon-green)';
    
    // Guardamos temporalmente la elección
    avatarTemporal = url; 
    mostrarToast("Identidad visual seleccionada.");
}

var avatarTemporal = "";

async function guardarCambiosPerfil() {
  // Verificamos que tengamos al usuario en memoria
  if (!sessionUser) return mostrarToast("Error: Sesión no encontrada.");

  const datos = {
    email: sessionUser.email,
    nombre: document.getElementById('edit-nombre').value,
    pregunta: document.getElementById('edit-pregunta').value,
    respuesta: document.getElementById('edit-respuesta').value,
    avatar: avatarTemporal || sessionUser.avatar
  };

  mostrarToast("Sincronizando coordenadas...");

  try {
    // FOCUS: Reemplazo exacto del motor manteniendo tu objeto 'datos'
    const res = await ejecutarEnServidor("actualizarDatosPerfil", datos);
    
    if (res.success) {
      // Actualizamos los datos en el navegador para que el cambio sea instantáneo
      sessionUser.nombre = datos.nombre;
      sessionUser.avatar = datos.avatar;
      
      // Persistencia en memoria local
      localStorage.setItem('weed_session', JSON.stringify(sessionUser));

      mostrarToast("¡Perfil actualizado con éxito!");

      // Volvemos automáticamente al dashboard para ver el cambio
      setTimeout(function() {
        cambiarVistaComunidad('dashboard');
        document.getElementById('user-avatar').src = sessionUser.avatar;
        document.getElementById('user-name-display').innerText = sessionUser.nombre;
      }, 1500);
    } else {
      mostrarToast("Error en el servidor: " + res.msg);
    }
  } catch (err) {
    mostrarToast("Falla de conexión: " + err);
  }
}
    
function mostrarPagos(e) {
  if (e && e.preventDefault) e.preventDefault();
  const modal = document.getElementById('modal-pagos-unique');

  if (modal) {
    // Unimos el Nombre del Banco y el Tipo de Cuenta en una sola línea
    const bancoCompleto = (configGlobal['BANCO_NOMBRE'] || '---') + " (" + (configGlobal['BANCO_TIPO'] || '---') + ")";
    
    document.getElementById('ind-pago-banco').innerText = bancoCompleto;
    document.getElementById('ind-pago-rut').innerText = configGlobal['BANCO_RUT'] || '---';
    document.getElementById('ind-pago-numero').innerText = configGlobal['BANCO_NUMERO'] || '---';
    document.getElementById('ind-pago-email').innerText = configGlobal['BANCO_CORREO'] || '---';

    modal.style.display = 'flex';
  }
}

function cerrarModalPagos() {
    document.getElementById('modal-pagos-unique').style.display = 'none';
}

/**
 * FUNCIÓN: VOLVER AL INICIO DESDE DASHBOARD
 * Cierra la Nave y actualiza el saludo en la pantalla principal.
 */
function volverInicioDesdeDashboard(e) {
    if (e) e.preventDefault();
    
    // 1. Cerramos el portal de comunidad
    cerrarComunidad();
    
    // 2. Ejecutamos la actualización de la interfaz principal
    actualizarInterfazSesion();
    
    // 3. Feedback visual
    mostrarToast("¡Bienvenido de vuelta a la expedición, " + sessionUser.nombre.split(' ')[0] + "!");
}

/**
 * FUNCIÓN: ACTUALIZAR INTERFAZ SESIÓN
 * Muestra u oculta el nombre del usuario en la barra superior de la web.
 */
function actualizarInterfazSesion() {
    const welcomeCard = document.getElementById('user-welcome-card');
    const nameSpan = document.getElementById('main-user-name');
    
    // Buscamos el enlace del menú por su función onclick
    const accesoLink = document.querySelector('a[onclick="mostrarAcceso(event)"]');
    
    if (sessionUser) {
        // 1. Mostrar cápsula de bienvenida en el TopBar
        if (welcomeCard) welcomeCard.style.display = 'flex';
        if (nameSpan) nameSpan.innerText = "EXPLORADOR: " + sessionUser.nombre.toUpperCase();
        
        // 2. Cambiar etiqueta del Menú a MI PANEL
        if (accesoLink) accesoLink.innerHTML = 'MI PANEL <i class="fas fa-user-check" style="font-size:0.6rem; margin-left:5px;"></i>';
    } else {
        // 3. Resetear si no hay sesión
        if (welcomeCard) welcomeCard.style.display = 'none';
        if (accesoLink) accesoLink.innerText = "ACCESO";
    }
}

/**
 * MOTOR DE HISTORIAL DE EXPEDICIONES
 * Renderiza los últimos 10 carritos con lógica de estados y re-compra.
 */
async function mostrarHistorial() {
  if (!sessionUser) return;
  
  // 1. CORRECCIÓN FOCUS: Cambiamos la vista para que el cliente VEA la pantalla
  cambiarVistaComunidad('historial');
  
  // 2. CORRECCIÓN FOCUS: El ID exacto que tienes en tu HTML (Línea 1267)
  const container = document.getElementById('lista-historial');
  if (!container) return;

  container.innerHTML = "<div class='loading-spinner-small'></div><p style='text-align:center; font-size:0.8rem;'>Rastreando registros pasados...</p>";

  try {
    const res = await ejecutarEnServidor("obtenerHistorial", { email: sessionUser.email });

    if (res && res.length > 0) {
      // 3. CORRECCIÓN FOCUS: Usar las variables exactas que devuelve tu Codigo.gs (Líneas 4824-4828)
      container.innerHTML = res.map(v => `
        <div class="historial-item" style="background: rgba(255,255,255,0.05); padding: 15px; border-radius: 10px; border: 1px solid var(--glass);">
          <div class="h-info" style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span class="h-id" style="color:var(--cian); font-weight:bold; font-size: 0.85rem;">${v.skuMaestro}</span>
            <span class="h-date" style="color:#888; font-size: 0.7rem;">${v.fecha}</span>
          </div>
          <div class="h-details" style="display: flex; justify-content: space-between; align-items: center;">
        <div class="h-total" style="font-family:var(--font-brand); font-size: 1.1rem; color:var(--amber);">$${Number(v.total).toLocaleString('es-CL')}</div>
        <div style="display:flex; gap:10px; align-items:center;">
          <div class="h-status" style="font-size: 0.75rem; font-weight: bold; background: rgba(0,0,0,0.5); padding: 4px 8px; border-radius: 4px;">${v.estado}</div>
          <button onclick='recomprarDesdeSKUMaestro(${v.receta})' style="background:var(--cian); color:black; border:none; padding:5px 10px; border-radius:4px; font-family:var(--font-brand); font-size:0.65rem; font-weight:bold; cursor:pointer;"><i class="fas fa-redo-alt"></i> REPETIR</button>
        </div>
      </div>
    </div>
  `).join('');    } else {
      container.innerHTML = `
        <div style="text-align:center; padding:30px; color:#555;">
          <i class="fas fa-box-open" style="font-size:2rem; margin-bottom:10px; opacity:0.3;"></i>
          <p>Aún no has realizado compras en esta dimensión.</p>
        </div>`;
    }
  } catch (e) {
    console.error("Falla en el historial:", e);
    container.innerHTML = "<p style='color:var(--amber); text-align:center;'>Error al conectar con la base de datos.</p>";
  }
}

// LA FUNCIÓN MÁGICA: Desglosa el SKU Maestro y llena el carrito real
function recomprarDesdeSKUMaestro(receta) {
    if(!receta || receta.length === 0) return;
    
    mostrarToast("Inyectando suministros al carrito...");
    
    receta.forEach(item => {
        // Buscamos el producto por su SKU original ('s') e insertamos según cantidad ('q')
        for(let i = 0; i < item.q; i++) {
            agregarAlCarrito(item.s);
        }
    });

    cerrarComunidad();
    toggleCart();
    mostrarToast("¡Carrito reconstruido con éxito!");
}

function mostrarBuzon() {
    cambiarVistaComunidad('buzon');
    // FOCUS: Cargamos los mensajes inmediatamente al entrar
    cargarChat();
    
    // Contador de caracteres dinámico (Línea 2262)
    setTimeout(() => {
        const input = document.getElementById('msg-input');
        if(input) {
            input.oninput = function() {
                document.getElementById('char-count').innerText = this.value.length + "/250";
            };
        }
    }, 50);
}

async function cargarChat() {
  if (!sessionUser) return;
  const container = document.getElementById('chat-box'); // <-- CORRECCIÓN VITAL DEL ID
  if (!container) return;

  try {
    const res = await ejecutarEnServidor("obtenerMensajes", { email: sessionUser.email });

    if (res && res.success && res.datos.length > 0) {
      container.innerHTML = res.datos.map(m => `
        <div style="display:flex; flex-direction:column; align-items: ${m.emisor === 'admin' ? 'flex-start' : 'flex-end'}; margin-bottom:10px;">
            <div style="background: ${m.emisor === 'admin' ? 'rgba(0,255,255,0.1)' : 'rgba(255,255,255,0.05)'}; padding: 10px 15px; border-radius: 12px; border-bottom-${m.emisor === 'admin' ? 'left' : 'right'}-radius: 2px; border: 1px solid ${m.emisor === 'admin' ? 'var(--cian)' : '#333'}; max-width: 85%;">
              <div style="font-size:0.85rem; color:white; line-height: 1.4;">${m.mensaje}</div>
              <div style="font-size:0.6rem; color:#888; text-align:right; margin-top:5px;">${m.fecha}</div>
            </div>
        </div>
      `).join('');
      setTimeout(() => { container.scrollTop = container.scrollHeight; }, 100);
    } else {
      container.innerHTML = '<p style="text-align:center; color:#666; font-size:0.8rem; margin-top:20px;">No hay transmisiones aún. ¡Inicia el contacto!</p>';
    }
  } catch (e) {
    console.error("Error en el sensor de mensajes:", e);
  }
}

async function ejecutarEnvioMensaje() {
  const input = document.getElementById('msg-input');
  if(!input) return;
  const msg = input.value.trim();
  if(!msg || !sessionUser) return;

  // FOCUS: Bloqueo visual para evitar doble envío
  input.disabled = true;
  input.placeholder = "Transmitiendo...";

  try {
    const res = await ejecutarEnServidor("enviarMensaje", { emisor: sessionUser.email, mensaje: msg });
    if(res.success) {
      input.value = '';
      input.disabled = false;
      input.placeholder = "Escribe tu mensaje...";
      document.getElementById('char-count').innerText = "0/250";
      // FOCUS: Recargamos el chat para ver nuestro propio mensaje enviado
      cargarChat();
    }
  } catch(e) {
    console.error("Error al enviar msj:", e);
    input.disabled = false;
    input.placeholder = "Error. Intenta de nuevo.";
  }
}

function calcularSubtotal() {
    return carrito.reduce((sum, item) => sum + (Number(item.precio) * item.cantidad), 0);
}

/**
 * SENSOR DE RETORNO DE MERCADO PAGO (SENSOR FOCUS)
 */
window.addEventListener('load', function() {
    const urlParams = new URLSearchParams(window.location.search);
    const status = urlParams.get('status');
    const paymentId = urlParams.get('payment_id');
    const externalRef = urlParams.get('external_reference');

    if (status === 'approved' && paymentId && externalRef) {
        // Esta función llama al WhatsApp con el link del comprobante
        enviarWhatsAppPostPago(externalRef, paymentId);
    }
});

function enviarWhatsAppPostPago(idPedido, idTransaccion) {
    const num = (configGlobal['WHATSAPP_ADMIN'] || '569').toString().replace(/\D/g, '');
    const comprobanteUrl = "https://www.mercadopago.cl/payments/" + idTransaccion + "/receipt";
    const msg = "🚀 *¡PAGO CONFIRMADO ESPACIO WEED!*\n\n📌 *ID Pedido:* " + idPedido + "\n🧾 *Comprobante:* " + comprobanteUrl + "\n\n*Hola, acabo de pagar. Coordinemos el retiro/envío.*";
    
    mostrarToast("¡Pago detectado! Abriendo WhatsApp...");
    setTimeout(() => {
        window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(msg), '_blank');
        window.history.replaceState({}, document.title, window.location.pathname);
    }, 2000);
}

// --- LÓGICA MÓDULO SOPORTE EVOLUCIONADO ---
function abrirSoporte() { document.getElementById('modal-soporte').style.display = 'flex'; }
function cerrarSoporte() { document.getElementById('modal-soporte').style.display = 'none'; }

function actualizarLabelSoporte(input) {
    const label = document.getElementById('lbl-sp-foto');
    if (input.files && input.files.length > 0) {
        label.innerHTML = '<i class="fas fa-check"></i> IMAGEN LISTA: ' + input.files[0].name;
        label.style.borderColor = 'var(--neon-green)';
        label.style.color = 'var(--neon-green)';
    } else {
        label.innerHTML = '<i class="fas fa-camera"></i> ADJUNTAR IMAGEN (MÁX 4MB)';
        label.style.borderColor = 'var(--cian)';
        label.style.color = 'var(--cian)';
    }
}

function enviarSolicitudSoporte() {
  const nombre = document.getElementById('sp-nombre').value.trim();
  const correo = document.getElementById('sp-correo').value.trim();
  const mensaje = document.getElementById('sp-mensaje').value.trim();
  const fileInput = document.getElementById('sp-adjunto');
  const btn = document.getElementById('btn-envio-soporte');

  if (!nombre || !correo || !mensaje) return mostrarToast("Rellena nombre, correo y mensaje.");

  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> TRANSMITIENDO...';

  let fotoBase64 = "";
  if (fileInput.files.length > 0) {
    const file = fileInput.files[0];
    if (file.size > 4 * 1024 * 1024) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-paper-plane"></i> ENVIAR AL MANDO CENTRAL';
      return mostrarToast("La imagen es muy pesada (Máx 4MB)");
    }
    const reader = new FileReader();
    reader.onload = function(e) {
      fotoBase64 = e.target.result; // Se envía el Base64 completo con el mime-type
      dispararSoporteAlServidor({ nombre, correo, mensaje, fotoBase64 });
    };
    reader.readAsDataURL(file);
  } else {
    dispararSoporteAlServidor({ nombre, correo, mensaje, fotoBase64 });
  }
}

async function dispararSoporteAlServidor(payload) {
  try {
    // LLAMA A LA FUNCIÓN DE CORREO QUE CREAMOS EN GOOGLE APPS SCRIPT
    const res = await ejecutarEnServidor("registrarTicketSoporte", payload);
    mostrarToast("🚀 ¡Mensaje enviado a tu correo exitosamente!");
    cerrarSoporte();
    
    // Limpieza
    document.getElementById('sp-nombre').value = "";
    document.getElementById('sp-correo').value = "";
    document.getElementById('sp-mensaje').value = "";
    document.getElementById('sp-adjunto').value = "";
    actualizarLabelSoporte({files:[]});
    
  } catch (err) {
    mostrarToast("Falla de conexión al enviar la solicitud.");
  } finally {
    document.getElementById('btn-envio-soporte').disabled = false;
    document.getElementById('btn-envio-soporte').innerHTML = '<i class="fas fa-paper-plane"></i> ENVIAR AL MANDO CENTRAL';
  }
}
    
async function renderRadar(productos) {
  const wrapper = document.getElementById('wrapper-sugerencias');
  if (!wrapper) return;

  // Si no hay productos en el radar, cargamos las sugerencias generales
  if (!productos || productos.length === 0) {
    try {
      // CORRECCIÓN FOCUS: Cambio a ejecutarEnServidor
      const dataDash = await ejecutarEnServidor("getDashboardData", { email: sessionUser.email });
      renderSugerenciasDinamicas(dataDash);
    } catch (err) {
      console.error("Error al cargar sugerencias:", err);
    }
    return;
  }

  document.getElementById('titulo-sugerencias').innerText = "CONTINUAR VIENDO...";

  wrapper.innerHTML = productos.map((p, i) => `
  <div class="sugerencia-item ${i === 0 ? 'active' : ''}" id="sug-${i}">
    <img src="${p.IMAGEN_URL}" class="img-sug">
    <div class="info-sug">
      <span class="badge-desc">VISTO RECIENTEMENTE</span>
      <div style="font-size:0.8rem; font-weight:bold; color:white; margin:5px 0;">${p.NOMBRE}</div>
      <div class="cian" style="font-weight:bold; margin-top:5px;">$${Number(p.PRECIO).toLocaleString('es-CL')}</div>
      <button class="btn-buy-now" style="font-size:0.5rem; padding:5px 10px; margin-top:5px;"
      onclick="agregarAlCarrito('${p.SKU}')">AÑADIR</button>
    </div>
  </div>
  `).join('');
}

/**
 * FUNCIÓN: cargarChatAdmin
 * Esta función es solo para Diego. Carga TODOS los mensajes de la hoja BUZON.
 */
async function cargarChatAdmin() {
  try {
    // CORRECCIÓN FOCUS: Cambio a ejecutarEnServidor
    const todosLosMensajes = await ejecutarEnServidor("obtenerTodosLosMensajes");
    
    const chatBox = document.getElementById('chat-box');
    if(!chatBox) return;

    chatBox.innerHTML = todosLosMensajes.map(m => `
    <div style="margin-bottom:10px; border-bottom:1px solid #333; padding-bottom:5px;">
      <small style="color:var(--amber);">${m.emisor} -> ${m.receptor}</small>
      <p style="font-size:0.75rem; margin:2px 0;">${m.mensaje}</p>
      <button onclick="prepararRespuesta('${m.emisor}')" style="font-size:0.5rem; background:var(--cian); border:none; padding:2px 5px; cursor:pointer;">RESPONDER</button>
    </div>
    `).join('');
  } catch (err) {
    console.error("Error al cargar chat admin", err);
  }
}
    
function prepararRespuesta(clienteEmail) {
    document.getElementById('msg-input').value = "@" + clienteEmail + " ";
    document.getElementById('msg-input').focus();
}


function renderSugerenciasDinamicas(res) {
    const wrapper = document.getElementById('wrapper-sugerencias');
    const dots = document.getElementById('dots-sugerencias');
    
    if (!wrapper || !res || !res.sugerencias) {
        console.error("Falla en la señal: No hay datos de sugerencias.");
        return;
    }

    // 1. Renderizar los productos sugeridos
    wrapper.innerHTML = res.sugerencias.map((s, i) => `
        <div class="sugerencia-item ${i === 0 ? 'active' : ''}" id="sug-${i}">
            <img src="${s.img}" class="img-sug">
            <div class="info-sug">
                <span class="badge-desc">${s.descuentoEtiqueta || 'DESTACADO'}</span>
                <div style="font-size:0.8rem; font-weight:bold; color:white; margin:5px 0;">${s.nombre}</div>
                <div class="cian" style="font-weight:bold; margin-top:5px;">$${Number(s.precioEspecial).toLocaleString('es-CL')}</div>
                <button class="btn-buy-now" style="font-size:0.5rem; padding:5px 10px; margin-top:5px;" 
                        onclick="agregarAlCarrito('${s.sku}')">AÑADIR</button>
            </div>
        </div>
    `).join('');

    // 2. Renderizar los indicadores (dots)
    if (dots) {
        dots.innerHTML = res.sugerencias.map((_, i) => `
            <div class="dot ${i === 0 ? 'active' : ''}" onclick="irASugerencia(${i})"></div>
        `).join('');
    }

    // 3. Iniciar el movimiento automático (Si tienes la función definida)
    if (typeof iniciarAutoSugerencias === "function") {
        iniciarAutoSugerencias(res.sugerencias.length);
    }
}

function agregarConVariantes(sku) {
    const sabor = document.getElementById('var-sabor') ? document.getElementById('var-sabor').value : '';
    const color = document.getElementById('var-color') ? document.getElementById('var-color').value : '';
    const tamano = document.getElementById('var-tamaño') ? document.getElementById('var-tamaño').value : '';

    // Creamos una nota con las variantes
    let variantesStr = [sabor, color, tamano].filter(v => v !== "").join(' | ');
    
    // Llamamos a tu función original de agregar al carrito
    // Pero le pasamos el SKU y las variantes (puedes ajustar tu función para recibir esto)
    agregarAlCarrito(sku, variantesStr); 
    
    cerrarModal();
    mostrarToast("PRODUCTO AÑADIDO CON ÉXITO");
}

function renderSocialIcons() {
    const container = document.getElementById('social-icons-container');
    if (!container) return;

    const redes = [
        { key: 'LINK_INSTAGRAM', icon: 'fab fa-instagram' },
        { key: 'LINK_FACEBOOK', icon: 'fab fa-facebook' },
        { key: 'LINK_YOUTUBE', icon: 'fab fa-youtube' },
        { key: 'LINK_TIKTOK', icon: 'fab fa-tiktok' }
    ];

    container.innerHTML = redes.map(red => {
        let link = configGlobal[red.key];
        
        // Si hay un link guardado en la base de datos
        if (link && link.trim() !== "") {
            link = link.trim();
            
            // --- NEURO-FILTRO DE CORRECCIÓN ---
            // 1. Corrige el error común de las 3 't'
            if (link.startsWith('htttps')) {
                link = link.replace('htttps', 'https');
            } 
            // 2. Si escriben solo "www.instagram...", le inyecta el protocolo seguro
            else if (!link.startsWith('http')) {
                link = 'https://' + link;
            }
            
            // Inyectamos el botón blindado con z-index para asegurar el clic
            return `<a href="${link}" target="_blank" style="color:white; margin-left:15px; font-size:1.2rem; transition:0.3s; position:relative; z-index:10000;" onmouseover="this.style.color='var(--cian)'" onmouseout="this.style.color='white'"><i class="${red.icon}"></i></a>`;
        }
        return '';
    }).join('');
}

/**
 * SENSOR DE ANUNCIO EMERGENTE (FOCUS)
 * Dispara instantáneamente para cubrir el tiempo de carga del catálogo.
 */
function verificarAnuncio() {
    const txt = configGlobal['ANUNCIO_TEXTO'];
    const img = configGlobal['ANUNCIO_IMAGEN'];

    // Si hay datos en el Excel (Config), armamos y disparamos
    if ((txt && txt.trim() !== "") || (img && img.trim() !== "")) {
        const modal = document.getElementById('modal-anuncio');
        const pTxt = document.getElementById('anuncio-texto');
        const pImg = document.getElementById('anuncio-img');

        if (txt && txt.trim() !== "") {
            pTxt.innerText = txt;
            pTxt.style.display = 'block';
        }

        if (img && img.trim() !== "") {
            pImg.src = img;
            pImg.style.display = 'block';
        }

        // Ejecución inmediata, sin esperas.
        modal.style.display = 'flex';
    }
}

// ==========================================
// MOTOR FOCUS: EL CONMUTADOR DE ATMÓSFERAS
// ==========================================
function encenderAtmosfera(tipo) {
    const canvas = document.getElementById('star-canvas');
    if (!canvas) return;

    // Reiniciamos estilos previos del fondo
    canvas.className = ''; 
    canvas.style.background = 'var(--bg-space)';
    
    // Si el usuario subió una imagen fija de fondo, no la pisamos con animaciones
    if (configGlobal['BG_IMG'] && configGlobal['BG_IMG'].trim() !== "") return;

        if (tipo === 'espacial') {
        // Tu hermoso fondo actual de estrellas aceleradas por tarjeta gráfica
        canvas.style.background = 'radial-gradient(circle at center, #1B2735 0%, #020204 100%)';
        // FOCUS CORRECCIÓN: Eliminamos la clase scrolling que movía el fondo y causaba la franja negra
    }
    else if (tipo === 'matrix') {
        // Atmósfera Cyberpunk / Verde hacker
        canvas.style.background = '#000';
        canvas.style.backgroundImage = 'radial-gradient(rgba(0, 40, 0, 0.4), #000)';
    } 
    else if (tipo === 'bokeh') {
        // Brisa Dorada / Elegante
        canvas.style.background = 'radial-gradient(circle at bottom, #2c1a04 0%, #020204 100%)';
    } 
    else if (tipo === 'vaporwave') {
        // Estética ochentera de Neón
        canvas.style.background = 'linear-gradient(to bottom, #140526, #020204)';
    } 
    else if (tipo === 'naturaleza') {
        // Verde orgánico / CBD relajante
        canvas.style.background = 'radial-gradient(circle at top, #061f10 0%, #020204 100%)';
    } 
    else if (tipo === 'ondas') {
        // Minimalismo institucional corporativo
        canvas.style.background = 'linear-gradient(135s, #0f172a, #020204)';
    } 
    else {
        // Ninguno (Fondo limpio de alto rendimiento)
        canvas.style.background = 'var(--bg-space)';
        canvas.style.backgroundImage = 'none';
    }
}

async function dispararComponenteLegal(accionServidor, e) {
  if (e) e.preventDefault();
  const modal = document.getElementById('modal-legal-dinamico');
  const contenedor = document.getElementById('cuerpo-legal-contenido');
  
  if(!modal || !contenedor) return;
  
  contenedor.innerHTML = '<div style="text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin cian" style="font-size:1.5rem;"></i><p style="font-size:0.75rem; margin-top:10px; opacity:0.5;">Verificando credenciales con el servidor...</p></div>';
  modal.style.display = 'flex';
  
  try {
    const res = await ejecutarEnServidor(accionServidor, {});
    if (res.success) {
      contenedor.innerHTML = res.html;
    } else {
      contenedor.innerHTML = '<p style="color:red; text-align:center; font-size:0.8rem;">Error al compilar el contrato legal.</p>';
    }
  } catch(err) {
    contenedor.innerHTML = '<p style="color:var(--amber); text-align:center; font-size:0.8rem;">Falla de conexión de red.</p>';
  }
}


async function aplicarCuponCarrito() {
    const inputElement = document.getElementById('input-cupon');
    if(!inputElement) return;
    
    const cod = inputElement.value.trim().toUpperCase();
    const msj = document.getElementById('msj-cupon');
    if(!cod) return;
    
    // FOCUS: CAJA FUERTE Y BYPASS ADMIN
    if(cod === 'ADMINWEED') {
        miCuponValidado = { codigo: 'ADMINWEED', pct: 0, sku: 'TODOS', especial: 'EFECTIVO' };
        if(msj) {
            msj.style.color = "var(--neon-green)";
            msj.innerText = "🚀 MODO ADMIN: Venta Efectivo / Transferencia Directa";
        }
        actualizarTotalCarrito();
        mostrarToast("MODO ADMIN ACTIVADO: Venta Presencial / Efectivo");
        return;
    }

    if(msj) {
        msj.style.color = "var(--amber)";
        msj.innerText = "Validando...";
    }

    try {
        const res = await ejecutarEnServidor("validarCuponCliente", {codigo: cod});
        if(res.success) {
            miCuponValidado = { codigo: cod, pct: res.porcentaje, sku: res.aplicaSku };
            if(msj) {
                msj.style.color = "var(--neon-green)";
                msj.innerText = `¡Cupón ${res.porcentaje}% aplicado!`;
            }
        } else {
            miCuponValidado = null;
            if(msj) {
                msj.style.color = "#ff4444";
                msj.innerText = res.msg;
            }
        }
        actualizarTotalCarrito(); 
    } catch(e) {
        if(msj) msj.innerText = "Falla de red al validar.";
    }
}

function registrarClicRadar(elementoTarget) {
    ejecutarEnServidor("registrarClicMetrica", { elemento: elementoTarget })
        .catch(e => console.log("Clic no registrado (Red o Bloqueador)"));
}

// ==========================================
// MOTOR FOCUS: GENERACIÓN DE LEADS COACH 3D
// ==========================================
function abrirModalAgencia(e) {
    if(e) e.preventDefault();
    document.getElementById('modal-agencia').style.display = 'flex';
    document.getElementById('form-agencia').style.display = 'block';
    document.getElementById('success-agencia').style.display = 'none';
}

async function enviarLeadAgencia() {
    const nombre = document.getElementById('ag-nombre').value.trim();
    const correo = document.getElementById('ag-correo').value.trim();
    const whatsapp = document.getElementById('ag-whatsapp').value.trim();
    const servicio = document.getElementById('ag-servicio').value;
    const btn = document.getElementById('btn-envio-agencia');

    if(!nombre || !correo || !whatsapp || !servicio) {
        return mostrarToast("Por favor, completa todos los campos del radar.");
    }

    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> TRANSMITIENDO...';

    const payload = {
        nombre: nombre,
        correo: correo,
        whatsapp: whatsapp,
        servicio: servicio
    };

    try {
        // Envia el correo a Coach3D usando la función que ya existe en el backend
        const res = await ejecutarEnServidor("registrarLeadAgencia", payload);
        
        if(res.success) {
            // Obtener el nombre de la tienda para el texto de WhatsApp
            const nombreTienda = configGlobal['NOMBRE_TIENDA'] || "una tienda asociada";
            
            // ---> COLOCA EL NÚMERO DE WHATSAPP DE COACH 3D AQUÍ <---
            const numDestino = "56976003402"; 
            
            const msgWa = `¡Hola Coach 3D Latam!%0A%0AVengo referido desde la tienda *${nombreTienda}*.%0A%0A*Mi Nombre:* ${nombre}%0A*Mi Solicitud:* ${servicio}%0A%0AMe gustaría coordinar para avanzar.`;
            
            const btnWa = document.getElementById('btn-wa-agencia');
            btnWa.href = `https://wa.me/${numDestino}?text=${msgWa}`;
            btnWa.target = "_blank";

            document.getElementById('form-agencia').style.display = 'none';
            document.getElementById('success-agencia').style.display = 'block';
        } else {
            mostrarToast("Error en transmisión.");
        }
    } catch(e) {
        mostrarToast("Falla de red al conectar con Coach 3D.");
    } finally {
        btn.disabled = false;
        btn.innerHTML = 'SOLICITAR CONTACTO';
    }
}

// ==========================================
// MOTOR FOCUS: EFECTO FOMO (SOCIAL PROOF)
// ==========================================
function iniciarFomoToast() {
    const mensajesFomo = [
        "Alguien de Santiago acaba de hacer una compra ⚡",
        "¡Stock bajando! Un usuario se llevó 3 unidades 🔥",
        "Alguien de Viña del Mar aprovechó una oferta 🚀",
        "Quedan pocas unidades de los más vendidos 👀",
        "Un usuario nuevo se acaba de registrar en la plataforma 🛸",
        "Alguien en Concepción agregó artículos a su carrito 🛒",
        "¡Una venta acaba de confirmarse con éxito! 💰",
        "Alguien de Antofagasta está por finalizar su pedido 📦",
        "Se aplicó un cupón de descuento recientemente 🎟️",
        "Un pedido acaba de ser despachado a Valparaíso 🚚",
        "Alguien en Temuco se llevó el último en stock ⏳",
        "¡Nuevos visitantes están explorando el catálogo! 👽",
        "Alguien de Iquique completó su expedición con éxito 🌌",
        "Un usuario frecuente acaba de realizar una nueva compra 🤝",
        "Alguien en Puerto Montt reservó productos en su carrito 🔒",
        "¡Boom! Alguien de La Serena encontró un regalo especial 🎁",
        "La comunidad sigue creciendo, nuevo cliente a bordo 🚀",
        "Alguien de Talca aprovechó el precio de oportunidad 📈",
        "Un usuario en Rancagua está coordinando su entrega 📲",
        "¡Envío gratis desbloqueado por un usuario en Chillán! 🎉",
        "Alguien de Arica valoró positivamente su experiencia ⭐",
        "Un producto acaba de volver a estar disponible 🔄",
        "Alguien en Copiapó hizo una compra express ⚡",
        "¡Atención! Un producto premium acaba de salir de la bodega 💎",
        "Alguien de Punta Arenas preparó su viaje a otro mundo 🛸",
        "Un usuario en Valdivia canjeó una promoción exclusiva 🤫",
        "Alguien de Osorno está navegando en la zona de ofertas 🎯",
        "¡Confirmación rápida! Pedido aprobado en Curicó ✅",
        "Alguien en Los Ángeles completó su registro 📝",
        "Un carrito abandonado acaba de ser recuperado ♻️"
    ];

    const fomoContainer = document.createElement('div');
    fomoContainer.id = 'fomo-toast-bubble';
    fomoContainer.style.cssText = 'position:fixed; bottom:20px; left:-350px; background:rgba(2,2,4,0.95); border:1px solid var(--cian); padding:10px 15px; border-radius:12px; display:flex; align-items:center; gap:12px; z-index:999997; transition:left 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275); box-shadow:0 8px 25px rgba(0,0,0,0.8); max-width: 280px; pointer-events:none; backdrop-filter:blur(5px);';
    
    fomoContainer.innerHTML = `
        <div style="background:var(--cian); color:black; width:25px; height:25px; border-radius:50%; display:flex; align-items:center; justify-content:center; flex-shrink:0; box-shadow:0 0 10px var(--cian);">
            <i class="fas fa-bell" style="font-size:0.7rem;"></i>
        </div>
        <div id="fomo-text-content" style="color:#ddd; font-size:0.7rem; font-family:var(--font-main); line-height:1.3; font-weight:600;"></div>
    `;
    document.body.appendChild(fomoContainer);

    setInterval(() => {
        // Silenciador: No mostrar si la persona está mirando un producto en detalle o pagando
        const modal = document.getElementById('modal-detalle');
        if(modal && modal.style.display === 'flex') return;
        
        const msg = mensajesFomo[Math.floor(Math.random() * mensajesFomo.length)];
        document.getElementById('fomo-text-content').innerHTML = msg;
        
        // Efecto rebote hacia adentro
        fomoContainer.style.left = '20px';
        
        // Se oculta a los 5.5 segundos
        setTimeout(() => {
            fomoContainer.style.left = '-350px';
        }, 5500);
        
    }, Math.floor(Math.random() * (45000 - 25000 + 1) + 25000)); // Aparece aleatoriamente entre cada 25s y 45s
}

// Iniciar Motor FOMO 8 segundos después de que cargue la página
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(iniciarFomoToast, 8000);
});


// ==========================================
// MOTOR FOCUS: APLICADOR DE ESTILOS DINÁMICOS Y UBICACIÓN
// ==========================================
function aplicarEstilosDinamicos(config) {
    if (!config) return;

    // 1. Fuentes
    const fontTitulos = config['FONT_TITULOS'] || "'Orbitron', sans-serif";
    const fontMenu = config['FONT_MENU'] || "'Montserrat', sans-serif";
    const fontCuerpo = config['FONT_CUERPO'] || "'Montserrat', sans-serif";

    const fontClean = (f) => f.split(',')[0].replace(/'/g, '').replace(/ /g, '+');
    const linkFonts = document.createElement('link');
    linkFonts.rel = 'stylesheet';
    linkFonts.href = `https://fonts.googleapis.com/css2?family=${fontClean(fontTitulos)}&family=${fontClean(fontMenu)}&family=${fontClean(fontCuerpo)}&display=swap`;
    document.head.appendChild(linkFonts);

    // 2. Colores Variables CSS
    const root = document.documentElement;
    if (config['COLOR_NEON']) root.style.setProperty('--neon-green', config['COLOR_NEON']);
    if (config['COLOR_AMBER']) root.style.setProperty('--amber', config['COLOR_AMBER']);
    if (config['COLOR_CIAN']) root.style.setProperty('--cian', config['COLOR_CIAN']);
    if (config['COLOR_BG']) root.style.setProperty('--bg-space', config['COLOR_BG']);
    
    if (config['COLOR_GLASS']) {
        const hex = config['COLOR_GLASS'];
        const opacidad = Number(config['OPACIDAD_GLASS'] || 5) / 100;
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        root.style.setProperty('--glass', `rgba(${r}, ${g}, ${b}, ${opacidad})`);
    }

    root.style.setProperty('--font-brand', fontTitulos);
    root.style.setProperty('--font-main', fontCuerpo);

    // 3. Favicon y Logo
    if (config['LOGO_PRINCIPAL'] && config['LOGO_PRINCIPAL'].trim() !== "") {
        const logoImg = document.querySelector('.main-logo');
        if (logoImg) logoImg.src = config['LOGO_PRINCIPAL'].trim();
    }
    
    if (config['FAVICON'] && config['FAVICON'].trim() !== "") {
        let fav = document.querySelector("link[rel*='icon']");
        if (!fav) {
            fav = document.createElement('link');
            fav.rel = 'shortcut icon';
            document.head.appendChild(fav);
        }
        fav.href = config['FAVICON'].trim();
    }

    // 4. Parche Banner
    if (config['BANNER_BG'] && config['BANNER_BG'].trim() !== "") {
        const header = document.querySelector('.header-wrap');
        const topBar = document.querySelector('.top-bar');
        if (header) {
            if (config['BANNER_BG'].startsWith('#')) {
                header.style.background = config['BANNER_BG'];
                if (topBar) topBar.style.background = config['BANNER_BG'];
            } else {
                header.style.backgroundImage = `url('${config['BANNER_BG']}')`;
                header.style.backgroundSize = 'cover';
                header.style.backgroundPosition = 'center';
            }
        }
    }

    if (config['BG_IMG'] && config['BG_IMG'].trim() !== "") {
        const canvas = document.getElementById('star-canvas');
        if (canvas) {
            canvas.style.backgroundImage = `url('${config['BG_IMG']}')`;
            canvas.style.backgroundSize = config['BG_MODO'] === 'cover' ? 'cover' : 'auto';
            canvas.style.backgroundRepeat = config['BG_MODO'] === 'cover' ? 'no-repeat' : 'repeat';
            canvas.style.animation = 'none';
        }
    }

    if (typeof encenderAtmosfera === "function") encenderAtmosfera(config['ATMOSFERA'] || 'espacial');

    // 5. UBICACIÓN Y VIDEO (La reparación clave)
    const btnMaps = document.getElementById('btn-abrir-maps');
    const txtDireccion = document.getElementById('texto-direccion-fisica');
    
    if (config['DIRECCION_TEXTO'] && config['DIRECCION_TEXTO'].trim() !== "") {
        if (btnMaps) {
            btnMaps.style.display = 'block';
            btnMaps.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(config['DIRECCION_TEXTO'].trim());
        }
        if (txtDireccion) {
            txtDireccion.style.display = 'block';
            txtDireccion.innerHTML = `<i class="fas fa-building" style="color:var(--cian); margin-right:5px;"></i> ${config['DIRECCION_TEXTO'].trim()}`;
        }
    } else {
        if (btnMaps) btnMaps.style.display = 'none';
        if (txtDireccion) txtDireccion.style.display = 'none';
    }

    const contenedorVideo = document.getElementById('contenedor-video-ubicacion');
    if (config['VIDEO_DRIVE_ID'] && config['VIDEO_DRIVE_ID'].trim() !== "") {
        if (contenedorVideo) contenedorVideo.style.display = 'block';
        const iframeVideo = document.querySelector('.caja-video iframe');
        if (iframeVideo) iframeVideo.src = `https://drive.google.com/file/d/${config['VIDEO_DRIVE_ID'].trim()}/preview`;
    } else {
        if (contenedorVideo) contenedorVideo.style.display = 'none';
    }

    // 6. INYECCIÓN PRO ESTILOS
    let styleTag = document.getElementById('focus-pro-styles');
    if (!styleTag) {
        styleTag = document.createElement('style');
        styleTag.id = 'focus-pro-styles';
        document.head.appendChild(styleTag);
    }
    
    const borde = config['borde'] || '15px';
    const alineacion = config['alineacion'] || 'center';
    const sombra = config['sombra'] || '0 15px 35px rgba(0,0,0,0.5)';
    const size = config['fontSize'] || '100';
    const weight = config['fontBold'] || 'normal';
    const italic = config['fontItalic'] || 'normal';
    const decor = config['fontUnderline'] || 'none';

    styleTag.innerHTML = `
        body { font-size: ${size}%; font-weight: ${weight}; font-style: ${italic}; }
        a, h1, h2, h3, p { text-decoration: ${decor} !important; }
        .product-card, .btn-nave-main, .btn-checkout, .login-card, .modal-content { border-radius: ${borde} !important; }
        .product-card:hover { box-shadow: ${sombra} !important; }
        .product-card > div { text-align: ${alineacion} !important; }
        .more-info-btn { border-radius: ${borde} !important; }
    `;
}
