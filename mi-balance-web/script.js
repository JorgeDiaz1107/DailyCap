let movimientos = [];

const simbolosDivisa = {
    USD: '$', MXN: '$', CAD: 'C$', EUR: '€', BRL: 'R$',
    GBP: '£', ARS: '$', CLP: '$', COP: '$', PEN: 'S/'
};

function obtenerDivisaActual() {
    return document.getElementById('divisa').value;
}

function obtenerSimboloDivisa() {
    const divisa = obtenerDivisaActual();
    return simbolosDivisa[divisa] || '$';
}

function obtenerFrecuenciaDias() {
    return parseInt(document.getElementById('frecuencia').value);
}

function actualizarSimbolosDivisa() {
    const simbolo = obtenerSimboloDivisa();
    document.getElementById('monedaSaldo').innerText = simbolo;
    document.getElementById('monedaTotal').innerText = simbolo;
    document.getElementById('monedaGasto').innerText = simbolo;
    
    calcularBalanceTotal();
    calcularTotalCuenta();
    actualizarHistorial();
}

function parsearFecha(fechaStr) {
    const partes = fechaStr.split('/');
    if (partes.length === 3) {
        const mes = parseInt(partes[0]) - 1;
        const dia = parseInt(partes[1]);
        const año = parseInt(partes[2]);
        return new Date(año, mes, dia);
    }
    return new Date();
}

function obtenerFechaUltimoIngresoPrincipal() {
    for (let i = 0; i < movimientos.length; i++) {
        if (movimientos[i].ingresoPrincipal > 0) {
            return movimientos[i].fecha;
        }
    }
    return null;
}

function calcularDiasRestantes() {
    const frecuenciaDias = obtenerFrecuenciaDias();
    const fechaUltimoIngresoStr = obtenerFechaUltimoIngresoPrincipal();
    
    if (!fechaUltimoIngresoStr) return null;
    
    const fechaIngreso = parsearFecha(fechaUltimoIngresoStr);
    const fechaProximoPago = new Date(fechaIngreso);
    fechaProximoPago.setDate(fechaIngreso.getDate() + frecuenciaDias);
    
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    
    const diferenciaMs = fechaProximoPago - hoy;
    const diasRestantes = Math.ceil(diferenciaMs / (1000 * 60 * 60 * 24));
    
    return diasRestantes >= 0 ? diasRestantes : 0;
}

function obtenerFechaActual() {
    return new Date().toLocaleDateString('en-US');
}

function buscarMovimientoPorFecha(fecha) {
    return movimientos.find(m => m.fecha === fecha);
}

// NUEVA FUNCIÓN: Calcular el saldo REAL de la cuenta (suma de todos los días)
function calcularSaldoRealCuenta() {
    if (movimientos.length === 0) return 0;
    
    let totalAcumulado = 0;
    for (let i = 0; i < movimientos.length; i++) {
        totalAcumulado += movimientos[i].saldo;
    }
    return totalAcumulado;
}

function cargarDatos() {
    const guardado = localStorage.getItem('movimientosGastos');
    if (guardado) {
        movimientos = JSON.parse(guardado);
    } else {
        movimientos = [];
    }
    
    actualizarHistorial();
    calcularBalanceTotal();
    calcularTotalCuenta();
    
    document.getElementById('divisa').addEventListener('change', () => {
        actualizarSimbolosDivisa();
    });
    
    document.getElementById('frecuencia').addEventListener('change', () => {
        calcularBalanceTotal();
    });
    
    actualizarSimbolosDivisa();
}

function calcular() {
    const ingresoPrincipal = parseFloat(document.getElementById('ingresoPrincipal').value) || 0;
    const ingresoExtra = parseFloat(document.getElementById('ingresoExtra').value) || 0;
    const gastosFijos = parseFloat(document.getElementById('gastosFijos').value) || 0;
    const gastosVariables = parseFloat(document.getElementById('gastosVariables').value) || 0;
    const ahorro = parseFloat(document.getElementById('ahorro').value) || 0;

    const ingresoTotal = ingresoPrincipal + ingresoExtra;
    const saldoDia = ingresoTotal - gastosFijos - gastosVariables - ahorro;

    const fechaActual = obtenerFechaActual();
    const movimientoExistente = buscarMovimientoPorFecha(fechaActual);
    
    if (movimientoExistente) {
        movimientoExistente.ingresoPrincipal += ingresoPrincipal;
        movimientoExistente.ingresoExtra += ingresoExtra;
        movimientoExistente.gastosFijos += gastosFijos;
        movimientoExistente.gastosVariables += gastosVariables;
        movimientoExistente.ahorro += ahorro;
        movimientoExistente.saldo = (movimientoExistente.ingresoPrincipal + movimientoExistente.ingresoExtra) - 
                                     movimientoExistente.gastosFijos - 
                                     movimientoExistente.gastosVariables - 
                                     movimientoExistente.ahorro;
    } else {
        movimientos.unshift({
            fecha: fechaActual,
            ingresoPrincipal: ingresoPrincipal,
            ingresoExtra: ingresoExtra,
            gastosFijos: gastosFijos,
            gastosVariables: gastosVariables,
            ahorro: ahorro,
            saldo: saldoDia
        });
    }
    
    movimientos.sort((a, b) => {
        const fechaA = parsearFecha(a.fecha);
        const fechaB = parsearFecha(b.fecha);
        return fechaB - fechaA;
    });
    
    if (movimientos.length > 100) movimientos.pop();
    
    localStorage.setItem('movimientosGastos', JSON.stringify(movimientos));
    
    document.getElementById('ingresoPrincipal').value = '';
    document.getElementById('ingresoExtra').value = '';
    document.getElementById('gastosFijos').value = '';
    document.getElementById('gastosVariables').value = '';
    document.getElementById('ahorro').value = '';
    
    actualizarHistorial();
    calcularBalanceTotal();
    calcularTotalCuenta();
}

function calcularBalanceTotal() {
    const simbolo = obtenerSimboloDivisa();
    const diasRestantes = calcularDiasRestantes();
    
    if (movimientos.length === 0) {
        document.getElementById('saldoHoy').innerHTML = '0.00';
        document.getElementById('gastarManana').innerHTML = '0.00';
        document.getElementById('alertaTexto').innerHTML = '';
        document.getElementById('diasRestantesInfo').innerHTML = '';
        document.getElementById('tituloGasto').innerHTML = '✨ Puedes gastar MAÑANA sin culpa';
        return;
    }
    
    // CORRECCIÓN AQUÍ: Usar el saldo REAL de la cuenta, no solo el saldo del día
    const saldoRealCuenta = calcularSaldoRealCuenta();
    document.getElementById('saldoHoy').innerHTML = `${saldoRealCuenta.toFixed(2)}`;
    
    if (diasRestantes !== null) {
        document.getElementById('diasRestantesInfo').innerHTML = `⏰ Días restantes para próximo pago: ${diasRestantes}`;
    } else {
        document.getElementById('diasRestantesInfo').innerHTML = `📝 Registra un ingreso principal para calcular los días restantes`;
    }
    
    // CORRECCIÓN AQUÍ: Verificar si el saldo REAL es negativo
    if (saldoRealCuenta < 0) {
        document.getElementById('tituloGasto').innerHTML = '🚫 ¡ALERTA! Estás en números rojos';
        document.getElementById('gastarManana').innerHTML = '0.00';
        document.getElementById('alertaTexto').innerHTML = `⚠️ Tu cuenta está en negativo (${simbolo}${saldoRealCuenta.toFixed(2)}). NO gastes más hasta tu próximo pago.`;
        document.getElementById('alertaTexto').style.color = 'red';
        document.getElementById('alertCard').style.borderBottomColor = '#f44336';
        return;
    }
    
    document.getElementById('tituloGasto').innerHTML = '✨ Puedes gastar MAÑANA sin culpa';
    
    const frecuenciaDias = obtenerFrecuenciaDias();
    const diasAPromediar = Math.min(frecuenciaDias, movimientos.length);
    const ultimosDias = movimientos.slice(0, diasAPromediar);
    const promedio = ultimosDias.reduce((sum, m) => sum + m.saldo, 0) / ultimosDias.length;
    const gastarManana = promedio * 0.5;
    
    document.getElementById('gastarManana').innerHTML = `${gastarManana.toFixed(2)}`;
    
    const ingresosUltimosDias = ultimosDias.reduce((sum, m) => sum + m.ingresoPrincipal + m.ingresoExtra, 0) / ultimosDias.length;
    const umbralAlerta = Math.max(ingresosUltimosDias * 0.1, 5);
    
    if (gastarManana < umbralAlerta || gastarManana > saldoRealCuenta) {
        document.getElementById('alertaTexto').innerHTML = `⚠️ ¡CUIDADO! Solo puedes gastar ${simbolo}${gastarManana.toFixed(2)} mañana. Aprieta el cinturón.`;
        document.getElementById('alertaTexto').style.color = 'red';
        document.getElementById('alertCard').style.borderBottomColor = '#f44336';
    } else {
        document.getElementById('alertaTexto').innerHTML = `✅ Vas bien. Puedes gastar ${simbolo}${gastarManana.toFixed(2)} mañana sin problemas.`;
        document.getElementById('alertaTexto').style.color = 'green';
        document.getElementById('alertCard').style.borderBottomColor = '#4CAF50';
    }
}

function calcularTotalCuenta() {
    if (movimientos.length === 0) {
        document.getElementById('totalCuenta').innerHTML = '0.00';
        document.getElementById('totalDetalle').innerHTML = '';
        return;
    }
    
    const saldoReal = calcularSaldoRealCuenta();
    document.getElementById('totalCuenta').innerHTML = `${saldoReal.toFixed(2)}`;
    
    const ingresosPrincipalTotal = movimientos.reduce((sum, m) => sum + m.ingresoPrincipal, 0);
    const ingresosExtraTotal = movimientos.reduce((sum, m) => sum + m.ingresoExtra, 0);
    const gastosTotal = movimientos.reduce((sum, m) => sum + m.gastosFijos + m.gastosVariables, 0);
    const ahorroTotal = movimientos.reduce((sum, m) => sum + m.ahorro, 0);
    const simbolo = obtenerSimboloDivisa();
    
    document.getElementById('totalDetalle').innerHTML = `
        📈 Ingresos: ${simbolo}${(ingresosPrincipalTotal + ingresosExtraTotal).toFixed(2)} 
        (sueldo: ${simbolo}${ingresosPrincipalTotal.toFixed(2)} + extra: ${simbolo}${ingresosExtraTotal.toFixed(2)}) | 
        📉 Gastos: ${simbolo}${gastosTotal.toFixed(2)} | 
        🐷 Ahorro: ${simbolo}${ahorroTotal.toFixed(2)}
    `;
}

function actualizarHistorial() {
    const contenedor = document.getElementById('listaMovimientos');
    const simbolo = obtenerSimboloDivisa();
    contenedor.innerHTML = '';
    
    if (movimientos.length === 0) {
        contenedor.innerHTML = '<div class="fila vacio">No hay movimientos registrados</div>';
        return;
    }
    
    movimientos.forEach(m => {
        const fila = document.createElement('div');
        fila.className = 'fila';
        
        let fechaMostrar = m.fecha;
        try {
            const fechaObj = parsearFecha(m.fecha);
            fechaMostrar = `${fechaObj.getDate()}/${fechaObj.getMonth()+1}/${fechaObj.getFullYear()}`;
        } catch(e) {}
        
        const saldoClase = m.saldo < 0 ? 'saldo-negativo' : 'saldo-positivo';
        
        fila.innerHTML = `
            <div class="col-fecha">${fechaMostrar}</div>
            <div class="col-ingreso">${simbolo}${(m.ingresoPrincipal + m.ingresoExtra).toFixed(2)}</div>
            <div class="col-fijos">${simbolo}${m.gastosFijos.toFixed(2)}</div>
            <div class="col-variables">${simbolo}${m.gastosVariables.toFixed(2)}</div>
            <div class="col-ahorro">${simbolo}${m.ahorro.toFixed(2)}</div>
            <div class="col-saldo ${saldoClase}">${simbolo}${m.saldo.toFixed(2)}</div>
        `;
        contenedor.appendChild(fila);
    });
}

function reiniciarTodo() {
    if (confirm("⚠️ ¿Estás SEGURO de que quieres borrar TODOS tus datos?\n\nEsta acción NO se puede deshacer.")) {
        localStorage.removeItem('movimientosGastos');
        movimientos = [];
        actualizarHistorial();
        calcularBalanceTotal();
        calcularTotalCuenta();
        
        document.getElementById('ingresoPrincipal').value = '';
        document.getElementById('ingresoExtra').value = '';
        document.getElementById('gastosFijos').value = '';
        document.getElementById('gastosVariables').value = '';
        document.getElementById('ahorro').value = '';
        
        alert("✅ Todos tus datos han sido borrados correctamente.\n\nPuedes empezar de cero.");
    }
}

cargarDatos();