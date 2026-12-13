document.addEventListener('DOMContentLoaded', () => {
  const SUPABASE_URL = 'https://owgmbdvzkpolnyabfkcp.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_x8MsmF6ThrrsCSLIY7VWiQ_VmesN0BY';

  const rawData = localStorage.getItem('shalom_cotizacion_actual');
  const cotizacion = rawData
    ? JSON.parse(rawData)
    : {
        codigo: 'SHL-' + Math.floor(100000 + Math.random() * 900000),
        origen: 'Huancayo',
        destino: 'Cusco',
        envoltorio: 'Sobre',
        dimensiones: '25x15x5 cm',
        peso: '1.0 kg',
        modalidad: 'En agencia',
        total: 13.0,
        fecha: new Date().toLocaleDateString('es-PE')
      };

  const montoNumerico =
    typeof cotizacion.total === 'number'
      ? cotizacion.total
      : parseFloat(String(cotizacion.total || '0').replace(/[^\d.]/g, '')) || 0;

  const totalFormateado = cotizacion.totalFormateado || `S/ ${montoNumerico.toFixed(2)}`;

  document.getElementById('resumenRuta').textContent = `${cotizacion.origen} → ${cotizacion.destino}`;
  document.getElementById('resumenDetalle').textContent = `${cotizacion.envoltorio} · ${cotizacion.peso} · ${cotizacion.modalidad}`;
  document.getElementById('resumenTotal').textContent = totalFormateado;

  let metodoSeleccionado = 'Yape QR';
  const panelYape = document.getElementById('panelYape');
  const panelAlterno = document.getElementById('panelAlterno');
  const textoAlterno = document.getElementById('textoAlterno');
  const bloqueOperacionAlterno = document.getElementById('bloqueOperacionAlterno');
  const msgError = document.getElementById('msgErrorPago');
  const btnConfirmar = document.getElementById('btnConfirmarPago');

  function mostrarError(texto) {
    if (!msgError) {
      alert(texto);
      return;
    }
    msgError.textContent = texto;
    msgError.classList.remove('hidden');
  }

  function ocultarError() {
    if (msgError) msgError.classList.add('hidden');
  }

  async function registrarEnvioEnSupabase(payload) {
    if (typeof supabaseClient !== 'undefined' && supabaseClient) {
      const { error } = await supabaseClient
        .from('envios')
        .upsert([payload], { onConflict: 'codigo' });

      if (error) {
        throw new Error(error.message);
      }
      return;
    }

    const res = await fetch(`${SUPABASE_URL}/rest/v1/envios?on_conflict=codigo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Prefer': 'resolution=merge-duplicates,return=representation'
      },
      body: JSON.stringify([payload])
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || 'No se pudo guardar en Supabase');
    }
  }

  document.querySelectorAll('.method-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      ocultarError();
      document.querySelectorAll('.method-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      metodoSeleccionado = btn.getAttribute('data-method');

      if (metodoSeleccionado === 'Yape QR') {
        panelYape.classList.remove('hidden');
        panelAlterno.classList.add('hidden');
      } else if (metodoSeleccionado === 'Plin') {
        panelYape.classList.add('hidden');
        panelAlterno.classList.remove('hidden');
        bloqueOperacionAlterno.classList.remove('hidden');
        textoAlterno.innerHTML =
          'Transfiere con <strong>Plin</strong> al número <strong>971101173</strong> e ingresa tu operación.';
      } else {
        panelYape.classList.add('hidden');
        panelAlterno.classList.remove('hidden');
        bloqueOperacionAlterno.classList.add('hidden');
        textoAlterno.innerHTML =
          'Se registrará tu orden para pago directo en <strong>ventanilla de agencia</strong>.';
      }
    });
  });

  document.getElementById('btnBack').addEventListener('click', () => {
    window.location.href = '../cotizacion.html';
  });

  btnConfirmar.addEventListener('click', async () => {
    ocultarError();

    let nroOperacion = '';

    if (metodoSeleccionado === 'Yape QR') {
      nroOperacion = document.getElementById('inpOperacion')?.value.trim() || '';
      const chkDeposito = document.getElementById('chkDeposito');

      if (nroOperacion.length < 5) {
        mostrarError('Ingresa un número de operación válido (mínimo 5 caracteres) de tu Yape.');
        return;
      }
      if (chkDeposito && !chkDeposito.checked) {
        mostrarError('Marca la casilla confirmando que ya realizaste el depósito al 971101173.');
        return;
      }
    } else if (metodoSeleccionado === 'Plin') {
      nroOperacion = document.getElementById('inpOperacionAlterno')?.value.trim() || '';
      const chkDepositoAlterno = document.getElementById('chkDepositoAlterno');

      if (nroOperacion.length < 5) {
        mostrarError('Ingresa un número de operación válido (mínimo 5 caracteres) de tu Plin.');
        return;
      }
      if (chkDepositoAlterno && !chkDepositoAlterno.checked) {
        mostrarError('Marca la casilla confirmando que ya realizaste la transferencia.');
        return;
      }
    } else {
      nroOperacion = 'AG-' + Math.floor(100000 + Math.random() * 900000);
    }

    btnConfirmar.disabled = true;
    btnConfirmar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>Registrando envío y pago...</span>';

    const codigoGuia = cotizacion.codigo || ('SHL-' + Math.floor(100000 + Math.random() * 900000));
    const estadoPagoFinal = metodoSeleccionado === 'Agencia' ? 'POR PAGAR EN AGENCIA' : 'PAGADO';
    const estadoEnvioFinal = metodoSeleccionado === 'Agencia' ? 'Pendiente de pago' : 'En tránsito';
    const fechaPagoStr = new Date().toLocaleDateString('es-PE');

    const registroEnvioBD = {
      codigo: codigoGuia,
      origen: cotizacion.origen,
      destino: cotizacion.destino,
      envoltorio: cotizacion.envoltorio || 'Sobre',
      dimensiones: cotizacion.dimensiones || '25x15x5 cm',
      peso: cotizacion.peso || '1.0 kg',
      modalidad: cotizacion.modalidad || 'En agencia',
      total: montoNumerico,
      estado: estadoEnvioFinal,
      estado_pago: estadoPagoFinal,
      metodo_pago: metodoSeleccionado,
      numero_operacion: nroOperacion,
      fecha: cotizacion.fecha || fechaPagoStr
    };

    try {
      await registrarEnvioEnSupabase(registroEnvioBD);
    } catch (err) {
      console.warn('Error al guardar en Supabase:', err);
      mostrarError('Aviso: no se pudo guardar en nube (' + err.message + '), continuando al comprobante.');
    }

    const comprobanteData = {
      ...cotizacion,
      codigo: codigoGuia,
      total: montoNumerico,
      totalFormateado,
      metodoPago: metodoSeleccionado,
      nroOperacion,
      estado: estadoEnvioFinal,
      estadoPago: estadoPagoFinal,
      fechaPago: new Date().toLocaleString('es-PE')
    };

    localStorage.setItem('shalom_comprobante_pago', JSON.stringify(comprobanteData));
    localStorage.setItem('shalom_ultimo_codigo_envio', codigoGuia);

    setTimeout(() => {
      window.location.href = '../comprobante/comprobante.html';
    }, 600);
  });
});