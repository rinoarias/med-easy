// Med-Easy Frontend Client Application

document.addEventListener('DOMContentLoaded', () => {
  // --- CONFIGURACIÓN Y ESTADO GENERAL ---
  const token = localStorage.getItem('med_easy_token');
  const usuarioInfo = JSON.parse(localStorage.getItem('med_easy_user'));
  
  // Determinar la página actual
  const path = window.location.pathname;
  const isLogin = path.endsWith('index.html') || path === '/' || path.endsWith('/');
  const isDashboard = path.includes('dashboard.html');
  const isPacientes = path.includes('pacientes.html');

  // --- CONTROL DE ACCESO (ROUTE GUARDS) ---
  if (!token && !isLogin) {
    // Si no hay sesión y no estamos en Login, redirigir
    window.location.href = 'index.html';
    return;
  }
  
  if (token && isLogin) {
    // Si ya hay sesión y estamos en Login, mandar a Dashboard
    window.location.href = 'dashboard.html';
    return;
  }

  // Si estamos autenticados, configurar cabeceras globales
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };

  // --- VARIABLES DE DATOS EN MEMORIA (PARA BÚSQUEDAS FLUIDAS) ---
  let pacientesLocal = [];
  let citasLocal = [];
  let medicosLocal = [];

  // --- INICIALIZACIÓN POR PÁGINAS ---
  if (isLogin) {
    initLogin();
  } else {
    // Común para páginas protegidas (Navbar, Sidebar, Info de usuario)
    verificarTokenYDatos();
    initCommonProtected();
    
    if (isDashboard) {
      initDashboard();
    }
    if (isPacientes) {
      initPacientes();
    }
  }

  // --- FUNCIONES COMUNES PROTEGIDAS ---
  
  // Verificar validez del token contra el servidor
  async function verificarTokenYDatos() {
    try {
      const response = await fetch('/api/auth/me', { headers });
      if (!response.ok) {
        throw new Error('Token expirado o inválido');
      }
      
      // Renderizar datos del usuario en la barra lateral
      if (usuarioInfo) {
        const displayName = document.getElementById('user-display-name');
        const displayRole = document.getElementById('user-display-role');
        const avatar = document.getElementById('user-avatar');
        
        if (displayName) displayName.textContent = `${usuarioInfo.username}`;
        if (displayRole) displayRole.textContent = usuarioInfo.rol;
        if (avatar) avatar.textContent = usuarioInfo.username.substring(0, 2).toUpperCase();
      }
    } catch (error) {
      console.warn('Sesión no válida:', error.message);
      logout();
    }
  }

  function initCommonProtected() {
    // Botón de Cerrar Sesión
    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
      btnLogout.addEventListener('click', (e) => {
        e.preventDefault();
        logout();
      });
    }

    // Toggle de Menú Móvil
    const mobileToggle = document.getElementById('mobile-sidebar-toggle');
    const sidebar = document.getElementById('app-sidebar');
    if (mobileToggle && sidebar) {
      mobileToggle.addEventListener('click', () => {
        sidebar.classList.toggle('show');
      });
    }

    // Mostrar fecha de hoy en el dashboard o páginas
    const dateDisplay = document.getElementById('current-date-display');
    if (dateDisplay) {
      const opciones = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
      dateDisplay.textContent = new Date().toLocaleDateString('es-ES', opciones);
    }
  }

  function logout() {
    localStorage.removeItem('med_easy_token');
    localStorage.removeItem('med_easy_user');
    showToast('Sesión cerrada correctamente.', 'success');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 1000);
  }

  // --- SECCIÓN: INICIAR LOGIN ---
  function initLogin() {
    const loginForm = document.getElementById('login-form');
    const errorAlert = document.getElementById('login-error-alert');
    const errorMessage = document.getElementById('login-error-message');
    const btnSubmit = document.getElementById('btn-login-submit');

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const username = document.getElementById('username').value;
      const password = document.getElementById('password').value;

      errorAlert.classList.add('d-none');
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Iniciando sesión...';

      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Ocurrió un error inesperado.');
        }

        // Guardar credenciales
        localStorage.setItem('med_easy_token', data.token);
        localStorage.setItem('med_easy_user', JSON.stringify(data.usuario));

        showToast(`¡Bienvenido de nuevo, ${data.usuario.username}!`, 'success');
        
        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 1200);

      } catch (err) {
        errorMessage.textContent = err.message;
        errorAlert.classList.remove('d-none');
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = 'Ingresar al Sistema <i class="fa-solid fa-arrow-right-to-bracket ms-2"></i>';
      }
    });
  }

  // --- SECCIÓN: INICIAR DASHBOARD ---
  function initDashboard() {
    const tableBody = document.getElementById('citas-table-body');
    const formCita = document.getElementById('form-nueva-cita');
    const selectPaciente = document.getElementById('cita-paciente');
    const selectMedico = document.getElementById('cita-medico');
    
    // Inputs de filtros
    const searchInput = document.getElementById('search-citas');
    const filterEstado = document.getElementById('filter-estado-cita');

    // Cargar toda la información necesaria
    cargarMetricas();
    cargarCitas();
    cargarPacientesParaSelect();
    cargarMedicosParaSelect();

    // Listener para filtros
    if (searchInput) searchInput.addEventListener('input', filtrarCitas);
    if (filterEstado) filterEstado.addEventListener('change', filtrarCitas);

    // Formulario de Nueva Cita
    if (formCita) {
      formCita.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const id_paciente = selectPaciente.value;
        const id_medico = selectMedico.value;
        const fecha_cita = document.getElementById('cita-fecha').value;
        const hora_cita = document.getElementById('cita-hora').value;
        const motivo_consulta = document.getElementById('cita-motivo').value;

        const errorAlert = document.getElementById('cita-error-alert');
        const errorMessage = document.getElementById('cita-error-message');

        errorAlert.classList.add('d-none');

        try {
          const response = await fetch('/api/citas', {
            method: 'POST',
            headers,
            body: JSON.stringify({ id_paciente, id_medico, fecha_cita, hora_cita, motivo_consulta })
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || 'No se pudo agendar la cita.');
          }

          showToast('Cita médica programada exitosamente.', 'success');
          formCita.reset();
          
          // Cerrar modal de Bootstrap
          const btnClose = document.getElementById('btn-close-modal-cita');
          if (btnClose) btnClose.click();

          // Recargar datos
          cargarMetricas();
          cargarCitas();

        } catch (err) {
          errorMessage.textContent = err.message;
          errorAlert.classList.remove('d-none');
        }
      });
    }

    // Funciones específicas del Dashboard
    async function cargarMetricas() {
      try {
        const res = await fetch('/api/citas/metrics', { headers });
        if (!res.ok) throw new Error('Error al obtener métricas');
        const data = await res.json();
        
        document.getElementById('metric-pacientes').textContent = data.totalPacientes;
        document.getElementById('metric-pendientes-hoy').textContent = data.citasPendientesHoy;
        document.getElementById('metric-pendientes-total').textContent = data.citasPendientes;
        document.getElementById('metric-completadas').textContent = data.citasCompletadas;
      } catch (err) {
        console.error('Error cargando métricas:', err);
      }
    }

    async function cargarCitas() {
      try {
        const res = await fetch('/api/citas', { headers });
        if (!res.ok) throw new Error('Error al cargar citas');
        citasLocal = await res.json();
        renderCitas(citasLocal);
      } catch (err) {
        console.error(err);
        tableBody.innerHTML = `
          <tr>
            <td colspan="6" class="text-center text-danger py-4">
              <i class="fa-solid fa-triangle-exclamation me-2"></i> Error al obtener citas.
            </td>
          </tr>`;
      }
    }

    function renderCitas(citas) {
      if (citas.length === 0) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="6" class="text-center py-4 text-muted">
              No hay citas agendadas registradas.
            </td>
          </tr>`;
        return;
      }

      tableBody.innerHTML = '';
      citas.forEach(cita => {
        const tr = document.createElement('tr');
        
        // Formatear Badge de Estado
        let badgeClass = 'badge-pending';
        let estadoLabel = 'Pendiente';
        if (cita.estado === 'Completada') {
          badgeClass = 'badge-completed';
          estadoLabel = 'Completada';
        } else if (cita.estado === 'Cancelada') {
          badgeClass = 'badge-cancelled';
          estadoLabel = 'Cancelada';
        }

        // Renderizado de Acciones condicionales
        let accionesHtml = '';
        if (cita.estado === 'Pendiente') {
          accionesHtml = `
            <div class="d-flex justify-content-end gap-1">
              <button class="btn btn-sm btn-outline-success btn-action-completar" data-id="${cita.id_cita}" title="Marcar como Completada">
                <i class="fa-solid fa-check"></i>
              </button>
              <button class="btn btn-sm btn-outline-danger btn-action-cancelar" data-id="${cita.id_cita}" title="Cancelar Cita">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>`;
        } else {
          accionesHtml = `<span class="text-muted fs-7">Sin acciones</span>`;
        }

        // Formatear Fecha y Hora
        const fechaFormateada = formatFecha(cita.fecha_cita);
        const horaFormateada = formatHora(cita.hora_cita);

        tr.innerHTML = `
          <td>
            <div class="fw-bold text-main">${fechaFormateada}</div>
            <div class="text-muted" style="font-size: 0.8rem;"><i class="fa-regular fa-clock me-1"></i>${horaFormateada}</div>
          </td>
          <td>
            <div class="fw-bold">${cita.paciente_nombre} ${cita.paciente_apellido}</div>
            <div class="text-muted" style="font-size: 0.8rem;"><i class="fa-regular fa-id-card me-1"></i>${cita.paciente_cedula}</div>
          </td>
          <td>
            <div>Dr. ${cita.medico_nombre} ${cita.medico_apellido}</div>
            <span class="badge bg-light text-dark font-monospace" style="font-size: 0.7rem;">${cita.medico_especialidad}</span>
          </td>
          <td>
            <div class="text-truncate" style="max-width: 200px;" title="${cita.motivo_consulta || ''}">
              ${cita.motivo_consulta || '<span class="text-muted italic">Sin motivo</span>'}
            </div>
          </td>
          <td>
            <span class="badge-custom ${badgeClass}">
              <span class="pulse-badge"></span>${estadoLabel}
            </span>
          </td>
          <td class="text-end">
            ${accionesHtml}
          </td>
        `;

        tableBody.appendChild(tr);
      });

      // Registrar Listeners para botones de acción
      document.querySelectorAll('.btn-action-completar').forEach(btn => {
        btn.addEventListener('click', () => cambiarEstadoCita(btn.dataset.id, 'Completada'));
      });
      document.querySelectorAll('.btn-action-cancelar').forEach(btn => {
        btn.addEventListener('click', () => cambiarEstadoCita(btn.dataset.id, 'Cancelada'));
      });
    }

    async function cambiarEstadoCita(id, nuevoEstado) {
      try {
        const res = await fetch(`/api/citas/${id}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ estado: nuevoEstado })
        });
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.error || 'Error al cambiar estado');

        showToast(`Cita marcada como ${nuevoEstado.toLowerCase()} con éxito.`, 'success');
        cargarMetricas();
        cargarCitas();
      } catch (err) {
        showToast(err.message, 'danger');
      }
    }

    function filtrarCitas() {
      const q = searchInput.value.toLowerCase().trim();
      const estado = filterEstado.value;

      const filtradas = citasLocal.filter(cita => {
        const matchQuery = 
          cita.paciente_nombre.toLowerCase().includes(q) ||
          cita.paciente_apellido.toLowerCase().includes(q) ||
          cita.paciente_cedula.includes(q);
        
        const matchEstado = (estado === 'Todos' || cita.estado === estado);

        return matchQuery && matchEstado;
      });

      renderCitas(filtradas);
    }

    async function cargarPacientesParaSelect() {
      try {
        const res = await fetch('/api/pacientes', { headers });
        if (!res.ok) throw new Error('Error al cargar pacientes');
        pacientesLocal = await res.json();
        
        selectPaciente.innerHTML = '<option value="">Seleccione un paciente...</option>';
        pacientesLocal.forEach(p => {
          const opt = document.createElement('option');
          opt.value = p.id_paciente;
          opt.textContent = `${p.apellido}, ${p.nombre} (${p.cedula})`;
          selectPaciente.appendChild(opt);
        });
      } catch (err) {
        console.error(err);
      }
    }

    async function cargarMedicosParaSelect() {
      try {
        const res = await fetch('/api/medicos', { headers });
        if (!res.ok) throw new Error('Error al cargar médicos');
        medicosLocal = await res.json();
        
        selectMedico.innerHTML = '<option value="">Seleccione un médico...</option>';
        medicosLocal.forEach(m => {
          const opt = document.createElement('option');
          opt.value = m.id_medico;
          opt.textContent = `Dr. ${m.nombre} ${m.apellido} - ${m.especialidad}`;
          selectMedico.appendChild(opt);
        });
      } catch (err) {
        console.error(err);
      }
    }
  }

  // --- SECCIÓN: INICIAR PACIENTES ---
  function initPacientes() {
    const tableBody = document.getElementById('pacientes-table-body');
    const formPaciente = document.getElementById('form-nuevo-paciente');
    const searchInput = document.getElementById('search-pacientes');

    cargarPacientes();

    // Formulario Nuevo Paciente
    if (formPaciente) {
      formPaciente.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const cedula = document.getElementById('paciente-cedula').value;
        const nombre = document.getElementById('paciente-nombre').value;
        const apellido = document.getElementById('paciente-apellido').value;
        const telefono = document.getElementById('paciente-telefono').value;
        const email = document.getElementById('paciente-email').value;

        const errorAlert = document.getElementById('paciente-error-alert');
        const errorMessage = document.getElementById('paciente-error-message');

        errorAlert.classList.add('d-none');

        try {
          const response = await fetch('/api/pacientes', {
            method: 'POST',
            headers,
            body: JSON.stringify({ cedula, nombre, apellido, telefono, email })
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || 'No se pudo crear el paciente.');
          }

          showToast('Paciente registrado correctamente.', 'success');
          formPaciente.reset();
          cargarPacientes(); // Recargar tabla

        } catch (err) {
          errorMessage.textContent = err.message;
          errorAlert.classList.remove('d-none');
        }
      });
    }

    // Buscador en tiempo real de pacientes
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        const q = searchInput.value.toLowerCase().trim();
        const filtrados = pacientesLocal.filter(p => {
          return p.nombre.toLowerCase().includes(q) ||
                 p.apellido.toLowerCase().includes(q) ||
                 p.cedula.includes(q);
        });
        renderPacientes(filtrados);
      });
    }

    async function cargarPacientes() {
      try {
        const res = await fetch('/api/pacientes', { headers });
        if (!res.ok) throw new Error('Error al obtener pacientes');
        pacientesLocal = await res.json();
        renderPacientes(pacientesLocal);
      } catch (err) {
        console.error(err);
        tableBody.innerHTML = `
          <tr>
            <td colspan="4" class="text-center text-danger py-4">
              <i class="fa-solid fa-triangle-exclamation me-2"></i> Error al cargar el listado.
            </td>
          </tr>`;
      }
    }

    function renderPacientes(pacientes) {
      if (pacientes.length === 0) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="4" class="text-center py-4 text-muted">
              No se encontraron pacientes registrados.
            </td>
          </tr>`;
        return;
      }

      tableBody.innerHTML = '';
      pacientes.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong class="font-monospace">${p.cedula}</strong></td>
          <td>
            <div class="fw-semibold text-main">${p.nombre} ${p.apellido}</div>
          </td>
          <td>${p.telefono ? p.telefono : '<span class="text-muted italic">No registrado</span>'}</td>
          <td>${p.email ? `<a href="mailto:${p.email}" class="text-primary">${p.email}</a>` : '<span class="text-muted italic">No registrado</span>'}</td>
        `;
        tableBody.appendChild(tr);
      });
    }
  }

  // --- COMPONENTES AUXILIARES Y FORMATO ---

  // Notificación flotante (Toast)
  function showToast(mensaje, tipo = 'primary') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast-custom ${tipo}`;
    
    let icon = 'fa-circle-info';
    if (tipo === 'success') icon = 'fa-circle-check';
    if (tipo === 'danger') icon = 'fa-triangle-exclamation';
    if (tipo === 'warning') icon = 'fa-circle-exclamation';

    toast.innerHTML = `
      <div class="d-flex align-items-center gap-2">
        <i class="fa-solid ${icon}"></i>
        <span>${mensaje}</span>
      </div>
      <button class="btn-close ms-3" style="font-size: 0.75rem;" aria-label="Close"></button>
    `;

    // Cerrar al dar click al botón de cerrar
    toast.querySelector('.btn-close').addEventListener('click', () => {
      toast.remove();
    });

    container.appendChild(toast);

    // Desaparecer automáticamente en 4 segundos
    setTimeout(() => {
      toast.style.animation = 'slideIn 0.3s ease-out reverse forwards';
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 4000);
  }

  // Formatear hora de 24 horas a 12 horas AM/PM
  function formatHora(timeStr) {
    if (!timeStr) return '';
    const partes = timeStr.split(':');
    let horas = parseInt(partes[0], 10);
    const minutos = partes[1];
    const ampm = horas >= 12 ? 'PM' : 'AM';
    horas = horas % 12;
    horas = horas ? horas : 12; // el número '0' debe ser '12'
    return `${horas}:${minutos} ${ampm}`;
  }

  // Formatear fecha YYYY-MM-DD a formato amigable (ej: "Lunes, 15 de Junio")
  function formatFecha(fechaStr) {
    if (!fechaStr) return '';
    // Reemplazar guiones por barras para evitar desvío de zona horaria local
    const fecha = new Date(fechaStr.replace(/-/g, '\/'));
    const opciones = { day: 'numeric', month: 'short', year: 'numeric' };
    return fecha.toLocaleDateString('es-ES', opciones);
  }

});
