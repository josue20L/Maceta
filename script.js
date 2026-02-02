/**
 * SOP Industrial - Sistema de Distribución y Control de Horno
 * Archivo JavaScript principal
 */

// Constantes de configuración
const CONFIG = {
    MAX_BANDEJAS: 16,
    UMBRAL_OPTIMO: 25,
    MACETAS_POR_BANDEJA: 25,
    RIELES_HORNO: 16,
    RIEL_CENTRADO: 5
};

// Estado de la aplicación
let appState = {
    totalMacetas: null,
    horaActual: 0,
    bandejasActivas: []
};

/**
 * Inicialización de la aplicación
 */
document.addEventListener('DOMContentLoaded', function() {
    inicializarEventListeners();
    limpiarVisualizaciones(); // Iniciar con visualizaciones limpias
});

/**
 * Configurar los event listeners
 */
function inicializarEventListeners() {
    // Input de macetas
    const totalInput = document.getElementById('totalInput');
    if (totalInput) {
        totalInput.addEventListener('input', validarEntradaMacetas);
        totalInput.addEventListener('change', ejecutarTodo);
    }
    
    // Selector de hora PD
    const horaPD = document.getElementById('horaPD');
    if (horaPD) {
        horaPD.addEventListener('change', updatePD);
    }
    
    // Botón de actualización
    const genBtn = document.getElementById('genBtn');
    if (genBtn) {
        genBtn.addEventListener('click', ejecutarTodo);
    }
}

/**
 * Validar entrada de macetas
 */
function validarEntradaMacetas(event) {
    const input = event.target;
    const valor = parseInt(input.value);
    
    // Si está vacío, no hacer nada
    if (input.value === '') {
        return;
    }
    
    // Validar que sea un número positivo y no exceda el máximo
    if (isNaN(valor) || valor < 1) {
        // No forzar a 1, solo mostrar error
        mostrarError('El número de macetas debe ser mayor a 0');
        input.value = '';
    } else if (valor > 800) {
        input.value = '';
        mostrarError('❌ CAPACIDAD MÁXIMA PERMITIDA: 800 macetas. No se puede procesar más de 800 macetas.');
    }
}

/**
 * Mostrar mensaje de error temporal
 */
function mostrarError(mensaje) {
    // Crear elemento de error si no existe
    let errorDiv = document.getElementById('error-message');
    if (!errorDiv) {
        errorDiv = document.createElement('div');
        errorDiv.id = 'error-message';
        errorDiv.style.cssText = `
            background: #e74c3c;
            color: white;
            padding: 10px;
            border-radius: 5px;
            margin: 10px 0;
            text-align: center;
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 1000;
            max-width: 300px;
        `;
        document.body.appendChild(errorDiv);
    }
    
    errorDiv.textContent = mensaje;
    errorDiv.style.display = 'block';
    
    // Ocultar después de 3 segundos
    setTimeout(() => {
        errorDiv.style.display = 'none';
    }, 3000);
}

/**
 * Mostrar notificación de advertencia
 */
function mostrarNotificacion(mensaje) {
    // Crear elemento de notificación si no existe
    let notifDiv = document.getElementById('notification-message');
    if (!notifDiv) {
        notifDiv = document.createElement('div');
        notifDiv.id = 'notification-message';
        notifDiv.style.cssText = `
            background: #f39c12;
            color: white;
            padding: 12px;
            border-radius: 5px;
            margin: 10px 0;
            text-align: center;
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 1001;
            max-width: 400px;
            font-weight: bold;
            box-shadow: 0 4px 8px rgba(0,0,0,0.3);
        `;
        document.body.appendChild(notifDiv);
    }
    
    notifDiv.textContent = mensaje;
    notifDiv.style.display = 'block';
    
    // Ocultar después de 5 segundos
    setTimeout(() => {
        notifDiv.style.display = 'none';
    }, 5000);
}

/**
 * Cambiar entre pestañas de navegación
 */
function switchTab(tabId, button) {
    // Remover clase activa de todas las secciones y botones
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Activar la sección y botón seleccionados
    const targetSection = document.getElementById(tabId);
    if (targetSection) {
        targetSection.classList.add('active');
        targetSection.classList.add('fade-in');
    }
    
    if (button) {
        button.classList.add('active');
    }
}

/**
 * Ejecutar todas las funciones principales
 */
function ejecutarTodo() {
    const totalInput = document.getElementById('totalInput');
    if (totalInput && totalInput.value !== '') {
        appState.totalMacetas = parseInt(totalInput.value) || null;
    } else {
        appState.totalMacetas = null;
    }
    
    // Si no hay macetas, limpiar las visualizaciones
    if (!appState.totalMacetas) {
        limpiarVisualizaciones();
        return;
    }
    
    ejecutarDistribucion();
    updatePD();
}

/**
 * Limpiar visualizaciones cuando no hay macetas
 */
function limpiarVisualizaciones() {
    const dryer = document.getElementById('dryer');
    const visualHorno = document.getElementById('visualHorno');
    const pdMsg = document.getElementById('pdMsg');
    
    if (dryer) dryer.innerHTML = '<p style="color: #888; text-align: center; padding: 40px;">Ingrese el número de macetas para ver la distribución</p>';
    if (visualHorno) visualHorno.innerHTML = '';
    if (pdMsg) pdMsg.innerHTML = '<span style="color: #888;">Ingrese el número de macetas para ver el plan de secado</span>';
}

/**
 * Actualizar la lógica de Programación Dinámica
 */
function updatePD() {
    const total = appState.totalMacetas;
    const horaSelect = document.getElementById('horaPD');
    const hora = horaSelect ? parseInt(horaSelect.value) : 0;
    
    // Calcular número de bandejas
    const nBandejas = calcularNumeroBandejas(total);
    
    // Determinar rieles activos
    appState.bandejasActivas = calcularRielesActivos(nBandejas);
    
    // Actualizar visualización del horno
    actualizarVisualHorno();
    
    // Actualizar mensaje de PD
    actualizarMensajePD(hora, total, nBandejas);
}

/**
 * Calcular número óptimo de bandejas
 */
function calcularNumeroBandejas(total) {
    if (total <= CONFIG.MAX_BANDEJAS * CONFIG.UMBRAL_OPTIMO) {
        return Math.ceil(total / CONFIG.UMBRAL_OPTIMO);
    }
    return CONFIG.MAX_BANDEJAS;
}

/**
 * Calcular rieles activos en el horno
 */
function calcularRielesActivos(nBandejas) {
    // Siempre comenzar desde arriba (riel 1) sin importar la cantidad
    const rielInicio = 1;
    const rieles = [];
    
    for (let i = 0; i < nBandejas; i++) {
        rieles.push(rielInicio + i);
    }
    
    return rieles;
}

/**
 * Actualizar visualización del horno
 */
function actualizarVisualHorno() {
    const visualHorno = document.getElementById('visualHorno');
    if (!visualHorno) return;
    
    visualHorno.innerHTML = '';
    
    for (let i = 1; i <= CONFIG.RIELES_HORNO; i++) {
        const isActive = appState.bandejasActivas.includes(i);
        const rail = document.createElement('div');
        rail.className = `rail ${isActive ? 'active' : ''}`;
        
        // Todos los rieles muestran "B" + número
        rail.setAttribute('data-label', `B${i}`);
        rail.setAttribute('aria-label', `Riel ${i} ${isActive ? 'activo' : 'inactivo'}`);
        visualHorno.appendChild(rail);
    }
}

/**
 * ... rest of the code remains the same ...
 * Actualizar mensaje de Programación Dinámica
 */
function actualizarMensajePD(hora, total, nBandejas) {
    const pdMsg = document.getElementById('pdMsg');
    if (!pdMsg) return;
    
    const rMin = Math.min(...appState.bandejasActivas);
    const rMax = Math.max(...appState.bandejasActivas);
    
    let mensaje = '';
    
    switch (hora) {
        case 0:
            mensaje = generarMensajeCarga(nBandejas, rMin, rMax);
            break;
        case 1:
            mensaje = generarMensajePrimerAjuste();
            break;
        case 2:
            mensaje = generarMensajeSalto(nBandejas, rMin, rMax);
            break;
        case 3:
            mensaje = generarMensajeAcabado();
            break;
        case 4:
            mensaje = generarMensajeFinalizacion(total);
            break;
        default:
            mensaje = 'Estado no reconocido';
    }
    
    pdMsg.innerHTML = mensaje;
}

/**
 * Generar mensaje para estado de carga
 */
function generarMensajeCarga(nBandejas, rMin, rMax) {
    return `ESTADO DE CARGA: Colocar <span class="highlight">${nBandejas} bandeja(s)</span> en los rieles <span class="highlight">${rMin} al ${rMax}</span> (comenzando desde arriba). <br><br><strong>Líneas naranjas activas:</strong> Rieles ${rMin}-${rMax}. El lado de mayor densidad (LD) debe mirar hacia el flujo principal para asegurar secado uniforme.`;
}

/**
 * Generar mensaje para primer ajuste
 */
function generarMensajePrimerAjuste() {
    return `PRIMER AJUSTE: Girar todas las bandejas 180° sobre su eje. <br><br><strong>Líneas naranjas activas:</strong> Todas las bandejas colocadas. Esto iguala el secado entre el lado derecho e izquierdo de la bandeja.`;
}

/**
 * Generar mensaje para salto de calidad
 */
function generarMensajeSalto(nBandejas, rMin, rMax) {
    if (nBandejas === 1) {
        return `SALTO DE CALIDAD: Mover la bandeja del Riel ${rMin} al <span class="highlight">Riel ${rMin + 4}</span>. <br><br><strong>Líneas naranjas activas:</strong> Riel ${rMin + 4} (nueva posición). Al ser una sola bandeja, este cambio de nivel evita el endurecimiento de la superficie y asegura que el núcleo se seque sin quemar los bordes. <span class="highlight">Girar 180° al reinsertar.</span>`;
    } else {
        return `SALTO ESPEJO: La bandeja del Riel ${rMin} (superior) intercambia lugar con la del Riel ${rMax} (inferior). <br><br><strong>Líneas naranjas activas:</strong> Rieles ${rMin} y ${rMax} (intercambiadas). Este "Salto Espejo" compensa la diferencia de temperatura vertical del horno y mantiene el secado uniforme. <span class="highlight">Obligatorio girar 180° al mover.</span>`;
    }
}

/**
 * Generar mensaje de acabado
 */
function generarMensajeAcabado() {
    return `ACABADO: Realizar el último giro de 180°. <br><br><strong>Líneas naranjas activas:</strong> Todas las bandejas en sus posiciones finales. En este punto la humedad debe estar estabilizada en el centro de cada maceta.`;
}

/**
 * Generar mensaje de finalización
 */
function generarMensajeFinalizacion(total) {
    return `FINALIZACIÓN: Proceso completado para las <span class="highlight">${total} macetas</span>. <br><br><strong>Líneas naranjas activas:</strong> Proceso finalizado, todas las bandejas listas para descarga. El modelo PD confirma un residuo de humedad de 0.0. Proceder a descargar.`;
}

/**
 * Ejecutar lógica de distribución de macetas
 */
function ejecutarDistribucion() {
    const total = appState.totalMacetas;
    const container = document.getElementById('dryer');
    
    if (!container) return;
    
    container.innerHTML = '';
    
    // Calcular parámetros de distribución
    const distribucion = calcularDistribucion(total);
    
    // Aplicar clase responsiva según número de bandejas
    aplicarClaseGridResponsiva(distribucion.bandejas);
    
    // Generar bandejas
    for (let i = 0; i < distribucion.bandejas; i++) {
        const macetasEnBandeja = distribucion.macetasPorBandeja[i];
        crearBandeja(i + 1, macetasEnBandeja, container, distribucion.bandejas);
    }
}

/**
 * Aplicar clase responsiva al grid según número de bandejas
 */
function aplicarClaseGridResponsiva(nBandejas) {
    const container = document.getElementById('dryer');
    if (!container) return;
    
    // Remover todas las clases de grid
    container.className = 'dryer-grid';
    
    // Aplicar clase solo cuando es exactamente 1 bandeja
    if (nBandejas === 1) {
        container.classList.add('single-tray');
    }
}

/**
 * Calcular distribución óptima de macetas
 */
function calcularDistribucion(total) {
    const nBandejas = calcularNumeroBandejas(total);
    const macetasBase = Math.floor(total / nBandejas);
    const residuo = total % nBandejas;
    
    const macetasPorBandeja = [];
    for (let i = 0; i < nBandejas; i++) {
        macetasPorBandeja.push(macetasBase + (residuo > i ? 1 : 0));
    }
    
    return {
        bandejas: nBandejas,
        macetasPorBandeja: macetasPorBandeja
    };
}

/**
 * Crear una bandeja individual
 */
function crearBandeja(id, macetasEnBandeja, container, totalBandejas) {
    const trayDiv = document.createElement('div');
    trayDiv.className = 'tray';
    
    // Agregar clase específica solo cuando es exactamente 1 bandeja
    if (totalBandejas === 1) {
        trayDiv.classList.add('single-tray');
    }
    
    trayDiv.setAttribute('aria-label', `Bandeja ${id} con ${macetasEnBandeja} macetas`);
    
    // Crear encabezado sin R/L
    const headerDiv = document.createElement('div');
    headerDiv.className = 'tray-header';
    
    headerDiv.innerHTML = `
        <span>Bandeja ${id}</span>
        <span>${macetasEnBandeja} U.</span>
    `;
    trayDiv.appendChild(headerDiv);
    
    // Crear grid de celdas
    const grid = crearGridMacetas(macetasEnBandeja);
    trayDiv.appendChild(grid);
    
    container.appendChild(trayDiv);
}

/**
 * Crear grid de macetas con algoritmo de capas
 */
function crearGridMacetas(macetasEnBandeja) {
    const grid = document.createElement('div');
    grid.className = 'grid';
    
    // Generar orden de llenado por capas
    const orden = generarOrdenCapas();
    
    // Crear mapa de ocupación
    const mapa = Array(5).fill().map(() => Array(10).fill(null));
    
    // Asignar macetas según el orden
    for (let i = 0; i < macetasEnBandeja && i < orden.length; i++) {
        const pos = orden[i];
        const tipo = (i < CONFIG.MACETAS_POR_BANDEJA) ? 'base' : 'relleno';
        mapa[pos.fila][pos.columna] = tipo;
    }
    
    // Crear celdas visuales
    for (let fila = 0; fila < 5; fila++) {
        for (let columna = 0; columna < 10; columna++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            
            if (mapa[fila][columna]) {
                cell.classList.add(mapa[fila][columna]);
            }
            
            cell.setAttribute('aria-label', `Posición ${fila + 1}-${columna + 1}: ${mapa[fila][columna] || 'vacía'}`);
            grid.appendChild(cell);
        }
    }
    
    return grid;
}

/**
 * Generar orden de llenado por capas (tresbolillo, paredes, centro)
 */
function generarOrdenCapas() {
    const capa1_tresbolillo = [];
    const capa2_paredes = [];
    const capa3_centro = [];
    
    // Capa 1: Patrón tresbolillo (ajedrez)
    for (let fila = 0; fila < 5; fila++) {
        for (let columna = 0; columna < 10; columna++) {
            const colReal = columna + 1;
            const filaReal = fila + 1;
            
            if ((filaReal + colReal) % 2 === 0) {
                capa1_tresbolillo.push({ fila, columna });
            }
        }
    }
    
    // Capa 2: Paredes exteriores
    for (let fila = 0; fila < 5; fila++) {
        for (let columna = 0; columna < 10; columna++) {
            const colReal = columna + 1;
            
            if ([1, 2, 9, 10].includes(colReal)) {
                // Verificar que no esté ya en capa1
                const yaAsignado = capa1_tresbolillo.some(pos => 
                    pos.fila === fila && pos.columna === columna
                );
                
                if (!yaAsignado) {
                    capa2_paredes.push({ fila, columna });
                }
            }
        }
    }
    
    // Capa 3: Centro restante
    for (let fila = 0; fila < 5; fila++) {
        for (let columna = 0; columna < 10; columna++) {
            const yaAsignado = capa1_tresbolillo.some(pos => 
                pos.fila === fila && pos.columna === columna
            ) || capa2_paredes.some(pos => 
                pos.fila === fila && pos.columna === columna
            );
            
            if (!yaAsignado) {
                capa3_centro.push({ fila, columna });
            }
        }
    }
    
    // Combinar capas en orden de prioridad
    return [...capa1_tresbolillo, ...capa2_paredes, ...capa3_centro];
}

/**
 * Función de utilidad para exportar datos
 */
function exportarDatos() {
    const datos = {
        timestamp: new Date().toISOString(),
        totalMacetas: appState.totalMacetas,
        bandejas: appState.bandejasActivas.length,
        distribucion: calcularDistribucion(appState.totalMacetas)
    };
    
    const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sop-industrial-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

