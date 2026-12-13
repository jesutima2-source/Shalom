document.addEventListener('DOMContentLoaded', function () {
  const btnModoLogin = document.getElementById('btnModoLogin');
  const btnModoRegistro = document.getElementById('btnModoRegistro');

  const loginDniForm = document.getElementById('loginDniForm');
  const registerForm = document.getElementById('registerForm');

  const modeBadge = document.getElementById('modeBadge');
  const authTitle = document.getElementById('authTitle');
  const authSubtitle = document.getElementById('authSubtitle');
  const cardHeading = document.getElementById('cardHeading');
  const cardSubheading = document.getElementById('cardSubheading');

  const loginDniInput = document.getElementById('loginDni');
  const regDniInput = document.getElementById('regDni');
  const regNombreInput = document.getElementById('regNombre');
  const regEmailInput = document.getElementById('regEmail');

  function activarModo(modo) {
    if (modo === 'login') {
      loginDniForm.style.display = 'block';
      registerForm.style.display = 'none';

      btnModoLogin.style.background = '#0056b3';
      btnModoLogin.style.color = '#ffffff';
      btnModoLogin.style.borderColor = '#0056b3';

      btnModoRegistro.style.background = '#f8fafc';
      btnModoRegistro.style.color = '#1e293b';
      btnModoRegistro.style.borderColor = '#cbd5e1';

      modeBadge.innerHTML = '<span class="status-dot"></span> ACCESO RÁPIDO • SOLO DNI';
      authTitle.textContent = 'Iniciar Sesión';
      authSubtitle.textContent = 'Ingresa tu DNI para acceder a tus envíos y cotizaciones';
      cardHeading.textContent = 'Ingreso por DNI';
      cardSubheading.textContent = 'Conexión directa sin contraseña';
    } else {
      loginDniForm.style.display = 'none';
      registerForm.style.display = 'block';

      btnModoRegistro.style.background = '#0056b3';
      btnModoRegistro.style.color = '#ffffff';
      btnModoRegistro.style.borderColor = '#0056b3';

      btnModoLogin.style.background = '#f8fafc';
      btnModoLogin.style.color = '#1e293b';
      btnModoLogin.style.borderColor = '#cbd5e1';

      modeBadge.innerHTML = '<span class="status-dot"></span> REGISTRO / INVITADO • DATOS BÁSICOS';
      authTitle.textContent = 'Registro de Datos';
      authSubtitle.textContent = 'Crea tu cuenta o continúa como invitado con tus datos personales';
      cardHeading.textContent = 'Nuevo Usuario / Invitado';
      cardSubheading.textContent = 'DNI, nombre completo y correo electrónico';
    }
  }

  function calcularIniciales(nombre) {
    const partes = (nombre || '').trim().split(/\s+/).filter(Boolean);
    if (partes.length >= 2) {
      return (partes[0][0] + partes[1][0]).toUpperCase();
    }
    if (partes.length === 1) {
      return partes[0].slice(0, 2).toUpperCase();
    }
    return 'US';
  }

  function guardarSesionYRedirigir(usuario) {
    const userData = {
      dni: usuario.dni,
      nombre: usuario.nombre_completo,
      email: usuario.email,
      tipo_cuenta: usuario.tipo_cuenta || 'SHALOM PRIME',
      iniciales: usuario.iniciales || calcularIniciales(usuario.nombre_completo)
    };

    localStorage.removeItem('shalom_user');
    localStorage.setItem('shalom_user', JSON.stringify(userData));
    window.location.href = 'envios/envio.html';
  }

  if (btnModoLogin) {
    btnModoLogin.addEventListener('click', () => activarModo('login'));
  }

  if (btnModoRegistro) {
    btnModoRegistro.addEventListener('click', () => activarModo('registro'));
  }

  [loginDniInput, regDniInput].forEach((input) => {
    if (input) {
      input.addEventListener('input', () => {
        input.value = input.value.replace(/\D/g, '').slice(0, 8);
      });
    }
  });

  if (loginDniForm) {
    loginDniForm.addEventListener('submit', async function (e) {
      e.preventDefault();

      const dniVal = loginDniInput.value.trim();
      if (dniVal.length !== 8) {
        alert('Por favor ingresa un DNI válido de 8 dígitos.');
        return;
      }

      if (typeof supabaseClient === 'undefined') {
        alert('Error: El cliente de Supabase no está inicializado.');
        return;
      }

      const btnSubmit = document.getElementById('btnSubmitLogin');
      btnSubmit.disabled = true;

      try {
        const { data, error } = await supabaseClient
          .from('usuarios')
          .select('*')
          .eq('dni', dniVal)
          .maybeSingle();

        if (error) {
          alert('Error de Supabase: ' + error.message);
          return;
        }

        if (!data) {
          const irARegistro = confirm(
            `El DNI ${dniVal} no está registrado aún. ¿Deseas registrarlo ahora?`
          );
          if (irARegistro) {
            activarModo('registro');
            if (regDniInput) regDniInput.value = dniVal;
            if (regNombreInput) regNombreInput.focus();
          }
          return;
        }

        guardarSesionYRedirigir(data);
      } catch (err) {
        console.error('Excepción de red al iniciar sesión:', err);
        alert('Error de red al conectar con Supabase.');
      } finally {
        btnSubmit.disabled = false;
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async function (e) {
      e.preventDefault();

      const dniVal = regDniInput.value.trim();
      const nombreVal = regNombreInput.value.trim();
      const emailVal = regEmailInput.value.trim();

      if (dniVal.length !== 8) {
        alert('Por favor ingresa un DNI válido de 8 dígitos.');
        return;
      }
      if (!nombreVal) {
        alert('Por favor ingresa tu nombre completo.');
        return;
      }
      if (!emailVal) {
        alert('Por favor ingresa tu correo electrónico.');
        return;
      }

      if (typeof supabaseClient === 'undefined') {
        alert('Error: El cliente de Supabase no está inicializado.');
        return;
      }

      const btnSubmit = document.getElementById('btnSubmitRegister');
      btnSubmit.disabled = true;

      try {
        const { data: existente, error: errorConsulta } = await supabaseClient
          .from('usuarios')
          .select('*')
          .eq('dni', dniVal)
          .maybeSingle();

        if (errorConsulta) {
          alert('Error al verificar DNI: ' + errorConsulta.message);
          return;
        }

        if (existente) {
          guardarSesionYRedirigir(existente);
          return;
        }

        const nuevoRegistro = {
          dni: dniVal,
          nombre_completo: nombreVal.toUpperCase(),
          email: emailVal.toLowerCase(),
          tipo_cuenta: 'INVITADO',
          iniciales: calcularIniciales(nombreVal)
        };

        const { data: creado, error: errorInsert } = await supabaseClient
          .from('usuarios')
          .insert([nuevoRegistro])
          .select()
          .single();

        if (errorInsert) {
          alert('No se pudo registrar el usuario: ' + errorInsert.message);
          return;
        }

        guardarSesionYRedirigir(creado || nuevoRegistro);
      } catch (err) {
        console.error('Excepción de red al registrar:', err);
        alert('Error de red al guardar en Supabase.');
      } finally {
        btnSubmit.disabled = false;
      }
    });
  }
});