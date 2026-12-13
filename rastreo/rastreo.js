document.addEventListener('DOMContentLoaded', async () => {
  const SUPABASE_URL = 'https://owgmbdvzkpolnyabfkcp.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_x8MsmF6ThrrsCSLIY7VWiQ_VmesN0BY';

  const btnProfile = document.getElementById('btnProfile');
  if (btnProfile) {
    btnProfile.addEventListener('click', function () {
      window.location.href = '../detalles/detalle.html';
    });
  }

  const searchTabs = document.querySelectorAll('.search-tab');
  let tabActiva = 'guia';

  searchTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      searchTabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      tabActiva = tab.getAttribute('data-tab') || 'guia';
      if (inputGuia) {
        inputGuia.placeholder =
          tabActiva === 'dni' ? 'Ingresa DNI o RUC (ej. 72132589)' : 'Ingresa número de guía (ej. SHL-...)';
      }
    });
  });

  const btnBuscar = document.getElementById('btnBuscar');
  const inputGuia = document.getElementById('inputGuia');
  const guideTag = document.querySelector('.guide-tag');
  const fichaGuia = document.getElementById('fichaGuia');
  const fichaDestino = document.getElementById('fichaDestino');
  const fichaRemitente = document.getElementById('fichaRemitente');
  const linkComprobante = document.getElementById('linkComprobante');
  const estadoSincronizacion = document.getElementById('estadoSincronizacion');

  const estadoActualTitulo = document.getElementById('estadoActualTitulo');
  const estadoActualSubtitulo = document.getElementById('estadoActualSubtitulo');
  const paso1Fecha = document.getElementById('paso1Fecha');
  const paso1Titulo = document.getElementById('paso1Titulo');
  const paso1Detalle = document.getElementById('paso1Detalle');
  const paso2Fecha = document.getElementById('paso2Fecha');
  const paso2Titulo = document.getElementById('paso2Titulo');
  const paso2Detalle = document.getElementById('paso2Detalle');
  const paso3Fecha = document.getElementById('paso3Fecha');
  const paso3Badge = document.getElementById('paso3Badge');
  const paso3Titulo = document.getElementById('paso3Titulo');
  const paso3Detalle = document.getElementById('paso3Detalle');

  let envioActual = {
    codigo: '893456789',
    origen: 'Lima Central',
    destino: 'Av. Huaylas 123, Chorrillos, Lima',
    envoltorio: 'Paquete',
    dimensiones: '30x20x15 cm',
    peso: '4.2 kg',
    modalidad: 'A domicilio',
    metodoPago: 'Registrado',
    nroOperacion: 'N/A',
    estado: 'Entregado',
    estadoPago: 'REGISTRADO',
    total: 'S/ 13.00',
    fechaPago: '18/10/2023'
  };

  function obtenerUsuarioActual() {
    try {
      return JSON.parse(localStorage.getItem('shalom_user') || 'null');
    } catch {
      return null;
    }
  }

  function formatearTotal(total) {
    if (typeof total === 'number') return `S/ ${total.toFixed(2)}`;
    const str = String(total || '13.00').trim();
    if (str.startsWith('S/')) return str;
    const num = parseFloat(str.replace(/[^\d.]/g, ''));
    return `S/ ${(isNaN(num) ? 13 : num).toFixed(2)}`;
  }

  function normalizarEnvioBD(row) {
    return {
      codigo: row.codigo,
      origen: row.origen || 'Huancayo',
      destino: row.destino || 'Cusco',
      envoltorio: row.envoltorio || 'Sobre',
      dimensiones: row.dimensiones || '25x15x5 cm',
      peso: row.peso || '1.0 kg',
      modalidad: row.modalidad || 'En agencia',
      metodoPago: row.metodo_pago || 'Yape QR',
      nroOperacion: row.numero_operacion || '-',
      estado: row.estado || 'En tránsito',
      estadoPago: row.estado_pago || 'PAGADO',
      total: formatearTotal(row.total),
      fechaPago: row.fecha || new Date().toLocaleDateString('es-PE')
    };
  }

  async function buscarEnSupabase(criterio) {
    const limpio = String(criterio || '').replace(/^#/, '').trim();
    if (!limpio) return null;

    const filtro =
      tabActiva === 'dni'
        ? `dni=eq.${encodeURIComponent(limpio)}&order=created_at.desc&limit=1`
        : `codigo=ilike.${encodeURIComponent(limpio)}&limit=1`;

    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/envios?${filtro}`, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`
        }
      });

      if (!res.ok) return null;
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        if (estadoSincronizacion) {
          estadoSincronizacion.textContent = 'Sincronizado con Supabase en vivo';
        }
        return normalizarEnvioBD(rows[0]);
      }
    } catch (err) {
      console.warn('Error consultando Supabase en rastreo:', err);
    }

    return null;
  }

  function obtenerRegistroLocal(codigo) {
    const limpio = String(codigo || '').replace(/^#/, '').trim();
    if (!limpio) return null;

    const comp = JSON.parse(localStorage.getItem('shalom_comprobante_pago') || 'null');
    if (comp && String(comp.codigo).toLowerCase() === limpio.toLowerCase()) {
      return {
        ...comp,
        total: formatearTotal(comp.total)
      };
    }

    const cot = JSON.parse(localStorage.getItem('shalom_cotizacion_actual') || 'null');
    if (cot && String(cot.codigo).toLowerCase() === limpio.toLowerCase()) {
      return {
        ...cot,
        estado: cot.estado || 'Cotizado',
        estadoPago: cot.estadoPago || 'COTIZADO',
        metodoPago: cot.metodoPago || 'Pendiente',
        nroOperacion: cot.nroOperacion || 'POR CONFIRMAR',
        total: formatearTotal(cot.total),
        fechaPago: cot.fecha || new Date().toLocaleDateString('es-PE')
      };
    }

    return null;
  }

  function actualizarTimelineYEstado(data) {
    const usuario = obtenerUsuarioActual();
    const remitenteNombre = usuario?.nombre || 'Jesús Alberto Timaná Gaspar';
    const fechaBase = data.fechaPago || new Date().toLocaleDateString('es-PE');
    const esPagado = String(data.estadoPago || '').toUpperCase().includes('PAGADO');
    const esPendienteAgencia = String(data.estadoPago || '').toUpperCase().includes('AGENCIA');

    if (guideTag) guideTag.textContent = `Guía #${data.codigo}`;
    if (fichaGuia) fichaGuia.textContent = data.codigo;
    if (fichaDestino) fichaDestino.textContent = `${data.destino} (${data.modalidad})`;
    if (fichaRemitente) fichaRemitente.textContent = remitenteNombre;

    if (esPagado) {
      if (estadoActualTitulo) estadoActualTitulo.textContent = 'Estado Actual: En tránsito';
      if (estadoActualSubtitulo) {
        estadoActualSubtitulo.textContent = `Pago verificado · Ruta ${data.origen} → ${data.destino}`;
      }
    } else if (esPendienteAgencia) {
      if (estadoActualTitulo) estadoActualTitulo.textContent = 'Estado Actual: Pendiente de pago en agencia';
      if (estadoActualSubtitulo) {
        estadoActualSubtitulo.textContent = `Orden registrada para ventanilla · ${data.origen} → ${data.destino}`;
      }
    } else {
      if (estadoActualTitulo) estadoActualTitulo.textContent = `Estado Actual: ${data.estado || 'Registrado'}`;
      if (estadoActualSubtitulo) {
        estadoActualSubtitulo.textContent = `Guía ${data.codigo} · ${data.origen} → ${data.destino}`;
      }
    }

    if (paso1Fecha) paso1Fecha.textContent = `${fechaBase} · Recepción`;
    if (paso1Titulo) paso1Titulo.textContent = `Registrado en origen: ${data.origen}`;
    if (paso1Detalle) paso1Detalle.textContent = `${data.envoltorio} (${data.peso} · ${data.dimensiones})`;

    if (paso2Fecha) paso2Fecha.textContent = `${fechaBase} · Ruta`;
    if (paso2Titulo) paso2Titulo.textContent = `Corredor nacional hacia: ${data.destino}`;
    if (paso2Detalle) {
      paso2Detalle.textContent = esPagado
        ? `Despacho programado · Comprobante ${data.codigo}`
        : `Esperando confirmación de pago (${data.estadoPago})`;
    }

    if (paso3Fecha) paso3Fecha.textContent = `${fechaBase} · Entrega`;
    if (paso3Badge) {
      paso3Badge.textContent = esPagado ? 'EN RUTA' : 'PENDIENTE';
    }
    if (paso3Titulo) {
      paso3Titulo.textContent =
        data.modalidad === 'A domicilio'
          ? `Reparto a domicilio en ${data.destino}`
          : `Disponible para recojo en agencia ${data.destino}`;
    }
    if (paso3Detalle) {
      paso3Detalle.textContent = `Remitente: ${remitenteNombre} · Total: ${data.total}`;
    }
  }

  async function cargarGuiaEnVista(criterio) {
    const limpio = String(criterio || '').replace(/^#/, '').trim();
    if (!limpio) return;

    const bdRegistro = await buscarEnSupabase(limpio);
    const localRegistro = obtenerRegistroLocal(limpio);
    const registro = bdRegistro || localRegistro;

    if (registro) {
      envioActual = registro;
      if (inputGuia && tabActiva === 'guia') inputGuia.value = registro.codigo;
      actualizarTimelineYEstado(registro);
      localStorage.setItem('shalom_comprobante_pago', JSON.stringify(registro));
      localStorage.setItem('shalom_codigo_rastreo', registro.codigo);
    } else {
      envioActual = {
        ...envioActual,
        codigo: limpio
      };
      if (guideTag) guideTag.textContent = `Guía #${limpio}`;
      if (fichaGuia) fichaGuia.textContent = limpio;
      if (estadoActualTitulo) estadoActualTitulo.textContent = `Guía #${limpio} sin registro en BD`;
      if (estadoActualSubtitulo) {
        estadoActualSubtitulo.textContent = 'Verifica el código o realiza una cotización y pago para registrarla.';
      }
    }
  }

  const params = new URLSearchParams(window.location.search);
  const guiaParam = params.get('guia');
  const codigoRastreoGuardado = localStorage.getItem('shalom_codigo_rastreo');
  const ultimoCodigoEnvio = localStorage.getItem('shalom_ultimo_codigo_envio');
  const ultimoComp = JSON.parse(localStorage.getItem('shalom_comprobante_pago') || 'null');
  const ultimaCot = JSON.parse(localStorage.getItem('shalom_cotizacion_actual') || 'null');

  const codigoInicial =
    guiaParam ||
    codigoRastreoGuardado ||
    ultimoCodigoEnvio ||
    ultimoComp?.codigo ||
    ultimaCot?.codigo ||
    inputGuia?.value;

  if (codigoInicial) {
    if (inputGuia) inputGuia.value = codigoInicial;
    await cargarGuiaEnVista(codigoInicial);
  }

  if (btnBuscar && inputGuia) {
    const ejecutarBusqueda = async () => {
      const codigo = inputGuia.value.trim().replace(/^#/, '');
      if (codigo !== '') {
        await cargarGuiaEnVista(codigo);
      } else {
        alert('Por favor ingresa un número de guía o DNI válido.');
      }
    };

    btnBuscar.addEventListener('click', ejecutarBusqueda);
    inputGuia.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') ejecutarBusqueda();
    });
  }

  if (linkComprobante) {
    linkComprobante.addEventListener('click', (e) => {
      e.preventDefault();
      localStorage.setItem('shalom_comprobante_pago', JSON.stringify(envioActual));
      window.location.href = '../cotizacion/comprobante/comprobante.html';
    });
  }

  const copyBtn = document.querySelector('.copy-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const textoCopiar = fichaGuia?.textContent || envioActual.codigo || '893456789';
      navigator.clipboard.writeText(textoCopiar);
      alert(`¡Número de guía ${textoCopiar} copiado al portapapeles!`);
    });
  }

  function generarBoletaPdf(data) {
    const { jsPDF } = window.jspdf;
    const ticketWidth = 115;
    const ticketHeight = 215;
    const doc = new jsPDF({ unit: 'mm', format: [ticketWidth, ticketHeight] });

    const margin = 7;
    const contentWidth = ticketWidth - margin * 2;
    const rightX = ticketWidth - margin;

    doc.setFillColor(19, 22, 34);
    doc.rect(0, 0, ticketWidth, 34, 'F');

    doc.setFillColor(214, 12, 35);
    doc.rect(0, 34, ticketWidth, 2, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.text('SHALOM', margin, 13);

    doc.setTextColor(214, 12, 35);
    doc.circle(margin + 31, 11.4, 1.5, 'F');

    doc.setTextColor(210, 215, 230);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('RED NACIONAL DE TRANSPORTE Y LOGÍSTICA', margin, 20);
    doc.text('Titular: Jesús Alberto Timaná Gaspar', margin, 25.5);
    doc.text('Yape / Plin / Soporte: 971101173', margin, 30.8);

    let y = 40;
    doc.setFillColor(245, 247, 251);
    doc.setDrawColor(214, 12, 35);
    doc.setLineWidth(0.55);
    doc.roundedRect(margin, y, contentWidth, 21, 2.5, 2.5, 'FD');

    doc.setTextColor(17, 24, 39);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('BOLETA DE SERVICIO', margin + 4, y + 6.8);
    doc.text(`N° ${data.codigo}`, rightX - 4, y + 6.8, { align: 'right' });

    doc.setTextColor(107, 114, 128);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.text(`Fecha: ${data.fechaPago || '-'}`, margin + 4, y + 12.8);

    const esPagado = String(data.estadoPago || '').toUpperCase().includes('PAGADO');
    doc.setFillColor(esPagado ? 22 : 13, esPagado ? 163 : 91, esPagado ? 74 : 198);
    doc.roundedRect(margin + 4, y + 14.8, 30, 4.6, 1.2, 1.2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.text(String(data.estadoPago || 'REGISTRADO'), margin + 19, y + 18, {
      align: 'center'
    });

    doc.setTextColor(55, 65, 81);
    doc.setFontSize(8);
    doc.text(`Op: ${data.nroOperacion || '-'}`, rightX - 4, y + 18, { align: 'right' });

    y = 65;
    doc.setFillColor(250, 251, 253);
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y, contentWidth, 21, 2.5, 2.5, 'FD');

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.text('RUTA DE ENVÍO', margin + 4, y + 6);

    doc.setTextColor(17, 24, 39);
    doc.setFontSize(11);
    doc.text(`${data.origen}  --->  ${data.destino}`, margin + 4, y + 12.5);

    doc.setTextColor(75, 85, 99);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Modalidad: ${data.modalidad}  ·  Pago: ${data.metodoPago}`, margin + 4, y + 18.2);

    y = 90;
    doc.setFillColor(19, 22, 34);
    doc.rect(margin, y, contentWidth, 8, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('CANT.', margin + 3, y + 5.3);
    doc.text('CONCEPTO', margin + 16, y + 5.3);
    doc.text('IMPORTE', rightX - 3, y + 5.3, { align: 'right' });

    y += 8;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(229, 231, 235);
    doc.rect(margin, y, contentWidth, 29, 'FD');

    doc.setTextColor(17, 24, 39);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.text('1', margin + 5.5, y + 8);
    doc.text(`Envío (${data.envoltorio})`, margin + 16, y + 8);
    doc.text(formatearTotal(data.total), rightX - 3, y + 8, { align: 'right' });

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Tramo: ${data.origen} a ${data.destino}`, margin + 16, y + 14.5);
    doc.text(`Peso: ${data.peso} · Medidas: ${data.dimensiones}`, margin + 16, y + 20.5);
    doc.text(`Entrega: ${data.modalidad}`, margin + 16, y + 26.5);

    y += 33.5;
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(13, 91, 198);
    doc.setLineWidth(0.5);
    doc.roundedRect(margin, y, contentWidth, 14.5, 2.5, 2.5, 'FD');

    doc.setTextColor(13, 91, 198);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.8);
    doc.text('TOTAL A PAGAR', margin + 4, y + 9.2);

    doc.setFontSize(11.5);
    doc.text(formatearTotal(data.total), rightX - 4, y + 9.4, { align: 'right' });

    y += 19;
    doc.setFillColor(245, 247, 251);
    doc.setDrawColor(209, 213, 219);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y, contentWidth, 22, 2.5, 2.5, 'FD');

    doc.setTextColor(17, 24, 39);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('¡Gracias por elegir nuestra empresa!', ticketWidth / 2, y + 8, {
      align: 'center'
    });

    doc.setTextColor(75, 85, 99);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('Jesús Alberto Timaná Gaspar', ticketWidth / 2, y + 14, { align: 'center' });
    doc.text('Atención al cliente · 971101173', ticketWidth / 2, y + 19, { align: 'center' });

    doc.setTextColor(120, 125, 135);
    doc.setFontSize(7.2);
    doc.text('Comprobante digital · Shalom Cargo', ticketWidth / 2, ticketHeight - 6, {
      align: 'center'
    });

    return doc;
  }

  const btnCargo = document.getElementById('btnDescargarCargo') || document.querySelector('.action-btn-light');
  if (btnCargo) {
    btnCargo.addEventListener('click', () => {
      const actualCodigo = (inputGuia?.value || envioActual.codigo || '893456789')
        .replace(/^#/, '')
        .trim();
      const registro = {
        ...envioActual,
        codigo: actualCodigo
      };
      const doc = generarBoletaPdf(registro);
      doc.save(`Boleta-${registro.codigo}.pdf`);
    });
  }

  const btnCompartir = document.getElementById('btnCompartir') || document.querySelector('.action-btn-dark');
  if (btnCompartir) {
    btnCompartir.addEventListener('click', async () => {
      const actualCodigo = (inputGuia?.value || envioActual.codigo || '893456789')
        .replace(/^#/, '')
        .trim();
      const registro = {
        ...envioActual,
        codigo: actualCodigo
      };
      const doc = generarBoletaPdf(registro);
      const blob = doc.output('blob');
      const file = new File([blob], `Boleta-${registro.codigo}.pdf`, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Boleta Shalom ${registro.codigo}`,
          text: `Guía ${registro.codigo}: ${registro.origen} -> ${registro.destino} · ${formatearTotal(registro.total)}`,
          files: [file]
        });
      } else {
        navigator.clipboard?.writeText(window.location.href);
        alert(`Enlace de rastreo listo para la guía #${registro.codigo}.`);
      }
    });
  }
});