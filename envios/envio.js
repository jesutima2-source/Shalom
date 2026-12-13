document.addEventListener('DOMContentLoaded', async function () {
  const SUPABASE_URL = 'https://owgmbdvzkpolnyabfkcp.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_x8MsmF6ThrrsCSLIY7VWiQ_VmesN0BY';

  const shipmentList = document.querySelector('.shipment-list');
  const chipCounter = document.querySelector('.summary-header .chip');

  function formatearTotal(total) {
    if (typeof total === 'number') return `S/ ${total.toFixed(2)}`;
    const str = String(total || '13.00').trim();
    if (str.startsWith('S/')) return str;
    const num = parseFloat(str.replace(/[^\d.]/g, ''));
    return `S/ ${(isNaN(num) ? 13 : num).toFixed(2)}`;
  }

  function mapearCategoriaYEstilo(env) {
    const estadoRaw = String(env.estado || '').toLowerCase();
    const pagoRaw = String(env.estadoPago || env.estado_pago || '').toUpperCase();

    if (estadoRaw.includes('entregado')) {
      return {
        category: 'entregado',
        barClass: 'green-bar',
        iconBgClass: 'green-bg',
        iconClass: 'fa-circle-check',
        pillClass: 'green-pill',
        pillText: 'Entregado'
      };
    }

    if (pagoRaw.includes('PAGADO') || estadoRaw.includes('tránsito') || estadoRaw.includes('transito')) {
      return {
        category: 'transito',
        barClass: 'blue-bar',
        iconBgClass: 'blue-bg',
        iconClass: 'fa-truck-fast',
        pillClass: 'blue-pill',
        pillText: env.estado || 'En tránsito'
      };
    }

    return {
      category: 'recoger',
      barClass: 'orange-bar',
      iconBgClass: 'orange-bg',
      iconClass: 'fa-box-archive',
      pillClass: 'orange-pill',
      pillText: env.estado || 'Pendiente de pago'
    };
  }

  async function obtenerEnviosDeSupabase() {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/envios?order=created_at.desc&limit=20`, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`
        }
      });
      if (!res.ok) return [];
      const rows = await res.json();
      return Array.isArray(rows) ? rows : [];
    } catch (err) {
      console.warn('No se pudieron cargar envíos desde Supabase:', err);
      return [];
    }
  }

  const mapaCombinado = {};

  // 1. Cargar registros desde localStorage
  const boletasMap = JSON.parse(localStorage.getItem('shalom_boletas_por_codigo') || '{}');
  const ultimoComprobante = JSON.parse(localStorage.getItem('shalom_comprobante_pago') || 'null');
  const ultimaCotizacion = JSON.parse(localStorage.getItem('shalom_cotizacion_actual') || 'null');

  Object.values(boletasMap).forEach((item) => {
    if (item && item.codigo) {
      mapaCombinado[item.codigo] = { ...item };
    }
  });

  if (ultimaCotizacion && ultimaCotizacion.codigo && !mapaCombinado[ultimaCotizacion.codigo]) {
    mapaCombinado[ultimaCotizacion.codigo] = {
      ...ultimaCotizacion,
      estadoPago: 'COTIZADO',
      fechaCorta: ultimaCotizacion.fecha || new Date().toLocaleDateString('es-PE')
    };
  }

  if (ultimoComprobante && ultimoComprobante.codigo) {
    mapaCombinado[ultimoComprobante.codigo] = {
      ...mapaCombinado[ultimoComprobante.codigo],
      ...ultimoComprobante,
      fechaCorta:
        mapaCombinado[ultimoComprobante.codigo]?.fechaCorta ||
        new Date().toLocaleDateString('es-PE')
    };
  }

  // 2. Combinar con registros reales en Supabase (tienen prioridad si existen)
  const filasSupabase = await obtenerEnviosDeSupabase();
  filasSupabase.forEach((row) => {
    if (row && row.codigo) {
      mapaCombinado[row.codigo] = {
        codigo: row.codigo,
        origen: row.origen,
        destino: row.destino,
        envoltorio: row.envoltorio,
        dimensiones: row.dimensiones,
        peso: row.peso,
        modalidad: row.modalidad,
        total: formatearTotal(row.total),
        estado: row.estado,
        estadoPago: row.estado_pago,
        metodoPago: row.metodo_pago,
        nroOperacion: row.numero_operacion,
        fechaCorta: row.fecha || new Date().toLocaleDateString('es-PE'),
        fromDb: true
      };
    }
  });

  const enviosDinamicos = Object.values(mapaCombinado);

  if (shipmentList && enviosDinamicos.length > 0) {
    enviosDinamicos.forEach((env) => {
      const codigoStr = String(env.codigo);
      // Evitar duplicar si ya existe una tarjeta base con ese mismo código
      if (shipmentList.querySelector(`.shipment-card[data-guia="${codigoStr}"]`)) {
        return;
      }

      const estilo = mapearCategoriaYEstilo(env);
      const fechaTexto = env.fechaCorta || env.fecha || new Date().toLocaleDateString('es-PE');
      const totalTexto = formatearTotal(env.total);

      const card = document.createElement('div');
      card.className = 'shipment-card';
      card.setAttribute('data-category', estilo.category);
      card.setAttribute('data-guia', codigoStr);
      card.style.cursor = 'pointer';

      card.innerHTML = `
        <div class="${estilo.barClass}"></div>
        <div class="shipment-icon-box ${estilo.iconBgClass}">
          <i class="fa-solid ${estilo.iconClass}"></i>
        </div>
        <div class="shipment-details">
          <strong>Guía #${codigoStr}</strong>
          <p>${env.origen} &rarr; ${env.destino} (${totalTexto})</p>
          <small><i class="fa-regular fa-calendar"></i> ${fechaTexto} · ${env.estadoPago || 'REGISTRADO'}</small>
        </div>
        <span class="status-pill ${estilo.pillClass}">${estilo.pillText}</span>
        <i class="fa-solid fa-chevron-right nav-arrow"></i>
      `;

      shipmentList.prepend(card);
    });
  }

  // 3. Funcionalidad de los botones de filtro (incluye tarjetas dinámicas)
  const tabButtons = document.querySelectorAll('.tab-btn');
  const shipmentCards = document.querySelectorAll('.shipment-card');

  function actualizarContadorVisibles() {
    if (!chipCounter) return;
    const visibles = Array.from(shipmentCards).filter((c) => c.style.display !== 'none').length;
    chipCounter.textContent = `${visibles} activos`;
  }

  actualizarContadorVisibles();

  tabButtons.forEach((button) => {
    button.addEventListener('click', function () {
      tabButtons.forEach((btn) => btn.classList.remove('active'));
      this.classList.add('active');

      const filter = this.getAttribute('data-filter');

      shipmentCards.forEach((card) => {
        const category = card.getAttribute('data-category');

        if (filter === 'todos') {
          card.style.display = 'flex';
        } else if (filter === 'transito' && category === 'transito') {
          card.style.display = 'flex';
        } else if (filter === 'recoger' && (category === 'recoger' || category === 'cotizado')) {
          card.style.display = 'flex';
        } else {
          card.style.display = 'none';
        }
      });

      actualizarContadorVisibles();
    });
  });

  // 4. Botón de perfil superior para regresar a la pantalla de detalles
  const btnProfile = document.getElementById('btnProfile');
  if (btnProfile) {
    btnProfile.addEventListener('click', function () {
      window.location.href = '../detalles/detalle.html';
    });
  }

  // 5. Funcionalidad para rastrear una nueva guía
  const btnRastrearNueva = document.getElementById('btnRastrearNueva');
  if (btnRastrearNueva) {
    btnRastrearNueva.addEventListener('click', function () {
      const nuevaGuia = prompt('Ingresa el número de tu guía Shalom (ej. SHL-...):');
      if (nuevaGuia && nuevaGuia.trim() !== '') {
        const codigoLimpio = nuevaGuia.trim().replace(/^#/, '');
        localStorage.setItem('shalom_codigo_rastreo', codigoLimpio);
        window.location.href = `../rastreo/rastreo.html?guia=${encodeURIComponent(codigoLimpio)}`;
      }
    });
  }

  // 6. Interacción al hacer clic en cualquier guía del listado
  shipmentCards.forEach((card) => {
    card.addEventListener('click', function () {
      const codigoAttr = this.getAttribute('data-guia');
      const guiaTexto = this.querySelector('strong')?.innerText || '';
      const codigoLimpio = codigoAttr || guiaTexto.replace(/Guía\s*#?/i, '').trim();

      if (codigoLimpio) {
        localStorage.setItem('shalom_codigo_rastreo', codigoLimpio);
        window.location.href = `../rastreo/rastreo.html?guia=${encodeURIComponent(codigoLimpio)}`;
      }
    });
  });
});