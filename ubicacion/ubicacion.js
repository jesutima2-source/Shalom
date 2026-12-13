document.addEventListener('DOMContentLoaded', () => {
  // 1. Redirección del botón de perfil superior hacia detalle.html
  const btnProfile = document.getElementById('btnProfile');
  if (btnProfile) {
    btnProfile.addEventListener('click', function () {
      window.location.href = '../detalles/detalle.html';
    });
  }

  const agenciasInfo = {
    central: {
      nombre: 'Shalom - Agencia Principal',
      direccion: 'Av. Paseo de la República 1420',
      estado: 'Abierto hasta las 20:00',
      distancia: 'A 1.8 km (7 min)',
      queryMaps: 'Shalom Av Paseo de la Republica 1420 Lima'
    },
    surco: {
      nombre: 'Agencia Surco - El Polo',
      direccion: 'Av. El Polo 540, Santiago de Surco',
      estado: 'Abierto hasta las 20:00',
      distancia: 'A 4.1 km (14 min)',
      queryMaps: 'Shalom Av El Polo 540 Surco Lima'
    },
    borja: {
      nombre: 'Agencia San Borja - Javier Prado',
      direccion: 'Av. Javier Prado Este 2310, San Borja',
      estado: 'Abierto hasta las 19:30',
      distancia: 'A 2.7 km (10 min)',
      queryMaps: 'Shalom Av Javier Prado Este 2310 San Borja'
    },
    canada: {
      nombre: 'Agencia La Victoria - Av. Canadá',
      direccion: 'Av. Canadá 1190, La Victoria',
      estado: 'Atención 24 Horas',
      distancia: 'A 1.4 km (6 min)',
      queryMaps: 'Shalom Av Canada 1190 La Victoria Lima'
    },
    'luna-pizarro': {
      nombre: 'Agencia La Victoria - Luna Pizarro',
      direccion: 'Jr. Luna Pizarro 642, La Victoria',
      estado: 'Abierto hasta las 20:00',
      distancia: 'A 0.9 km (4 min)',
      queryMaps: 'Shalom Jr Luna Pizarro 642 La Victoria Lima'
    },
    lince: {
      nombre: 'Agencia Lince - Petit Thouars',
      direccion: 'Av. Petit Thouars 1822, Lince',
      estado: 'Abierto hasta las 21:00',
      distancia: 'A 2.3 km (9 min)',
      queryMaps: 'Shalom Av Petit Thouars 1822 Lince Lima'
    }
  };

  let agenciaActual = agenciasInfo.central;

  const mapCardTitle = document.getElementById('mapCardTitle');
  const mapCardAddress = document.getElementById('mapCardAddress');
  const mapCardStatus = document.getElementById('mapCardStatus');
  const mapCardDistance = document.getElementById('mapCardDistance');
  const mapPins = document.querySelectorAll('.map-pin[data-agency-key]');

  function actualizarTarjetaMapa(key) {
    const info = agenciasInfo[key];
    if (!info) return;
    agenciaActual = info;

    if (mapCardTitle) mapCardTitle.textContent = info.nombre;
    if (mapCardAddress) mapCardAddress.textContent = info.direccion;
    if (mapCardStatus) mapCardStatus.textContent = info.estado;
    if (mapCardDistance) mapCardDistance.textContent = info.distancia;

    mapPins.forEach((pin) => {
      pin.classList.toggle('active-pin', pin.getAttribute('data-agency-key') === key);
    });

    localStorage.setItem('shalom_agencia_seleccionada', JSON.stringify(info));
  }

  mapPins.forEach((pin) => {
    pin.addEventListener('click', () => {
      const key = pin.getAttribute('data-agency-key');
      actualizarTarjetaMapa(key);
    });
  });

  // 2. Filtros interactivos (Pills) + filtrado de lista
  const pillBtns = document.querySelectorAll('.pill-btn');
  const agencyItems = document.querySelectorAll('.agency-item');
  const inputUbicacion = document.getElementById('inputUbicacion');

  function aplicarFiltros() {
    const activePill = document.querySelector('.pill-btn.active');
    const filtroTipo = activePill?.getAttribute('data-filter') || 'abierto';
    const textoBuscado = (inputUbicacion?.value || '').trim().toLowerCase();

    agencyItems.forEach((item) => {
      const esExtra = item.classList.contains('extra-agency');
      if (esExtra && !mostrandoTodas) {
        item.style.display = 'none';
        return;
      }

      const tags = (item.getAttribute('data-tags') || 'abierto').toLowerCase();
      const contenido = item.textContent.toLowerCase();

      const cumplePill = filtroTipo === 'abierto' || tags.includes(filtroTipo);
      const cumpleTexto = !textoBuscado || contenido.includes(textoBuscado) || textoBuscado.includes('lima');

      item.style.display = cumplePill && cumpleTexto ? 'flex' : 'none';
    });
  }

  let mostrandoTodas = false;
  const btnVerTodas = document.getElementById('btnVerTodas');
  const tituloOtrasAgencias = document.getElementById('tituloOtrasAgencias');

  if (btnVerTodas) {
    btnVerTodas.addEventListener('click', (e) => {
      e.preventDefault();
      mostrandoTodas = !mostrandoTodas;
      btnVerTodas.textContent = mostrandoTodas ? 'Ver menos' : 'Ver todas';
      if (tituloOtrasAgencias) {
        tituloOtrasAgencias.textContent = mostrandoTodas
          ? 'TODAS LAS AGENCIAS DISPONIBLES (6)'
          : 'OTRAS AGENCIAS DISPONIBLES (4)';
      }
      aplicarFiltros();
    });
  }

  pillBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      pillBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      aplicarFiltros();
    });
  });

  if (inputUbicacion) {
    inputUbicacion.addEventListener('input', aplicarFiltros);
  }

  // 3. Botón de "Cómo llegar"
  const btnComoLlegar = document.querySelector('.btn-como-llegar');
  if (btnComoLlegar) {
    btnComoLlegar.addEventListener('click', () => {
      const urlMaps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        agenciaActual.queryMaps
      )}`;
      window.open(urlMaps, '_blank', 'noopener,noreferrer');
    });
  }

  // Botones GPS
  const btnGps = document.getElementById('btnGps');
  const btnMapaGps = document.getElementById('btnMapaGps');
  const centrarEnAgencia = () => {
    actualizarTarjetaMapa('central');
    if (inputUbicacion) inputUbicacion.value = 'La Victoria, Lima';
    aplicarFiltros();
  };
  if (btnGps) btnGps.addEventListener('click', centrarEnAgencia);
  if (btnMapaGps) btnMapaGps.addEventListener('click', centrarEnAgencia);

  // 4. Limpiar buscador
  const btnClear = document.getElementById('btnClear');
  if (btnClear && inputUbicacion) {
    btnClear.addEventListener('click', () => {
      inputUbicacion.value = '';
      inputUbicacion.focus();
      aplicarFiltros();
    });
  }

  // 5. Clic en agencias de la lista
  agencyItems.forEach((item) => {
    item.addEventListener('click', () => {
      const key = item.getAttribute('data-agency-key');
      if (key && agenciasInfo[key]) {
        actualizarTarjetaMapa(key);
      } else {
        const nombreAgencia = item.querySelector('strong')?.textContent || 'Agencia';
        if (mapCardTitle) mapCardTitle.textContent = nombreAgencia;
      }
    });
  });
});