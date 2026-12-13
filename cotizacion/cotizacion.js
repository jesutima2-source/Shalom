document.addEventListener('DOMContentLoaded', () => {
  const btnProfile = document.getElementById('btnProfile');
  if (btnProfile) {
    btnProfile.addEventListener('click', function () {
      window.location.href = '../detalles/detalle.html';
    });
  }

  const pkgCards = document.querySelectorAll('.pkg-card');
  const deliveryBtns = document.querySelectorAll('.delivery-btn');
  const costDisplay = document.getElementById('cost-display');
  const costDetailText = document.getElementById('cost-detail-text');
  const inpPeso = document.getElementById('inp-peso');
  const inpLargo = document.getElementById('inp-largo');
  const inpAncho = document.getElementById('inp-ancho');
  const inpAlto = document.getElementById('inp-alto');
  const selectOrigen = document.getElementById('select-origen');
  const selectDestino = document.getElementById('select-destino');
  const btnSubmit = document.getElementById('btn-submit');

  let currentPkg = 'sobre';
  let currentDelivery = 'agencia';

  function obtenerUsuarioActual() {
    try {
      return JSON.parse(localStorage.getItem('shalom_user') || 'null');
    } catch {
      return null;
    }
  }

  function calcularTarifa() {
    const peso = Math.max(0.5, parseFloat(inpPeso?.value) || 1);
    const largo = Math.max(1, parseFloat(inpLargo?.value) || 1);
    const ancho = Math.max(1, parseFloat(inpAncho?.value) || 1);
    const alto = Math.max(1, parseFloat(inpAlto?.value) || 1);

    const pesoVolumetrico = (largo * ancho * alto) / 6000;
    const pesoFacturable = Math.max(peso, pesoVolumetrico);

    let total = 10.0;

    if (currentPkg === 'caja') total += 5.0;
    if (currentPkg === 'bulto') total += 12.0;
    if (currentDelivery === 'domicilio') total += 8.0;

    if (selectOrigen && selectDestino && selectOrigen.value !== selectDestino.value) {
      const ruta = `${selectOrigen.value}|${selectDestino.value}`;
      const rutasLargas = [
        'Huancayo|Cusco',
        'Cusco|Huancayo',
        'Lima (Matriz)|Cusco',
        'Cusco|Lima (Matriz)',
        'Lima (Matriz)|Piura',
        'Piura|Lima (Matriz)',
        'Huancayo|Piura',
        'Piura|Huancayo'
      ];
      total += rutasLargas.includes(ruta) ? 5.0 : 3.0;
    }

    if (pesoFacturable > 1) {
      total += (pesoFacturable - 1) * 3.5;
    }

    return {
      total: Number(total.toFixed(2)),
      pesoFacturable: Number(pesoFacturable.toFixed(2))
    };
  }

  function calculateCost() {
    if (!costDisplay) return;
    const { total, pesoFacturable } = calcularTarifa();
    const nuevoTexto = `S/ ${total.toFixed(2)}`;

    if (costDisplay.textContent.trim() !== nuevoTexto) {
      costDisplay.textContent = nuevoTexto;
      costDisplay.classList.remove('precio-actualizado');
      void costDisplay.offsetWidth;
      costDisplay.classList.add('precio-actualizado');
      setTimeout(() => costDisplay.classList.remove('precio-actualizado'), 220);
    }

    if (costDetailText) {
      costDetailText.textContent = `IGV y rastreo • Facturable: ${pesoFacturable.toFixed(1)} kg`;
    }
  }

  pkgCards.forEach((card) => {
    card.addEventListener('click', () => {
      pkgCards.forEach((c) => c.classList.remove('active'));
      card.classList.add('active');
      currentPkg = card.getAttribute('data-pkg');
      calculateCost();
    });
  });

  deliveryBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      deliveryBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentDelivery = btn.getAttribute('data-delivery');
      calculateCost();
    });
  });

  [inpPeso, inpLargo, inpAncho, inpAlto, selectOrigen, selectDestino].forEach((elem) => {
    if (elem) {
      elem.addEventListener('input', calculateCost);
      elem.addEventListener('change', calculateCost);
    }
  });

  if (btnSubmit) {
    btnSubmit.addEventListener('click', (e) => {
      e.preventDefault();

      const origenVal = selectOrigen?.value || 'Huancayo';
      const destinoVal = selectDestino?.value || 'Cusco';

      if (origenVal === destinoVal) {
        alert('El origen y el destino no pueden ser iguales. Selecciona ciudades distintas.');
        return;
      }

      const activePkgCard = document.querySelector('.pkg-card.active');
      const envoltorioNombre = activePkgCard?.querySelector('.pkg-title')?.textContent.trim() || currentPkg;

      const activeDeliveryBtn = document.querySelector('.delivery-btn.active');
      const modalidadNombre = activeDeliveryBtn?.querySelector('span')?.textContent.trim() || currentDelivery;

      const largo = parseFloat(inpLargo?.value) || 25;
      const ancho = parseFloat(inpAncho?.value) || 15;
      const alto = parseFloat(inpAlto?.value) || 5;
      const peso = parseFloat(inpPeso?.value) || 1.0;
      const { total } = calcularTarifa();
      const usuario = obtenerUsuarioActual();

      const cotizacionData = {
        codigo: 'SHL-' + Math.floor(100000 + Math.random() * 900000),
        usuario_dni: usuario?.dni || null,
        usuario_nombre: usuario?.nombre || null,
        origen: origenVal,
        destino: destinoVal,
        envoltorio: envoltorioNombre,
        dimensiones: `${largo}x${ancho}x${alto} cm`,
        peso: `${peso.toFixed(1)} kg`,
        modalidad: modalidadNombre,
        estado: 'Cotizado',
        estadoPago: 'COTIZADO',
        total: total,
        totalFormateado: `S/ ${total.toFixed(2)}`,
        fecha: new Date().toLocaleDateString('es-PE')
      };

      localStorage.setItem('shalom_cotizacion_actual', JSON.stringify(cotizacionData));
      window.location.href = './pagos/pago.html';
    });
  }

  calculateCost();
});