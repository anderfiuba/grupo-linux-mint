const URL_API = "http://localhost:3000/reservas";
const URL_EQUIPAMIENTOS = "http://localhost:3000/equipamientos";

const formulario = document.getElementById("form-reserva");
const horaInicio = document.getElementById("hora_inicio");
const horaFin = document.getElementById("hora_fin");

const tablaReservas = document.querySelector("#tabla_reservas tbody");

const filtroFecha = document.getElementById("filtro_fecha");

const filtroEquipamiento = document.getElementById("filtro_equipamiento");

const filtroEstado = document.getElementById("filtro_estado");

const notificacion = document.getElementById("notificacion");
let temporizadorNotificacion;

function cargarHorarios() {
    const horarios = [];

    for (let hora = 8; hora <= 22; hora++) {
        horarios.push(`${String(hora).padStart(2, "0")}:00`);

        if (hora < 22) {
            horarios.push(`${String(hora).padStart(2, "0")}:30`);
        }
    }

    horarios.forEach(function (horario) {
    horaInicio.add(new Option(horario, horario));
});

actualizarHorariosFin();
}
function actualizarHorariosFin() {
    const inicioSeleccionado = horaInicio.value;

    horaFin.innerHTML = '<option value="">Seleccioná un horario</option>';

    if (!inicioSeleccionado) {
        return;
    }

    const opcionesInicio = horaInicio.options;

    for (let i = 0; i < opcionesInicio.length; i++) {
        const horario = opcionesInicio[i].value;

        if (horario > inicioSeleccionado) {
            horaFin.add(new Option(horario, horario));
        }
    }
}
horaInicio.addEventListener("change", actualizarHorariosFin);

let reservas = [];

let equipamientos = [];

let reservaEnEdicion = null;
const tituloFormulario = document.getElementById("titulo-formulario");
const botonConfirmar = document.getElementById("confirmar_reserva");
const botonCancelar = document.getElementById("cancelar_edicion");

function cancelarEdicion() {
    reservaEnEdicion = null;
    formulario.reset();

    tituloFormulario.textContent = "Nueva Reserva";
    botonConfirmar.textContent = "Confirmar reserva";
    botonCancelar.hidden = true;
}
function mostrarNotificacion(mensaje, tipo) {
    clearTimeout(temporizadorNotificacion);

    notificacion.textContent = mensaje;
    notificacion.className = `notificacion ${tipo}`;
    notificacion.hidden = false;

    temporizadorNotificacion = setTimeout(function () {
        ocultarNotificacion();
    }, 5000);
}
function ocultarNotificacion() {
    notificacion.hidden = true;
    notificacion.textContent = "";
    notificacion.className = "notificacion";
}

botonCancelar.addEventListener("click", cancelarEdicion);

async function cargarEquipamientos() {
    try {
        const respuesta = await fetch(URL_EQUIPAMIENTOS);

        if (!respuesta.ok) {
            throw new Error("Error al obtener los equipamientos");
        }

        equipamientos = await respuesta.json();

        const selectorFormulario = document.getElementById("equipamiento");

        const selectorFiltro = document.getElementById("filtro_equipamiento");

        equipamientos.forEach(function(equipamiento) {
            const opcionFormulario = document.createElement("option");
            opcionFormulario.value = equipamiento.id;
            opcionFormulario.textContent = equipamiento.nombre;
            selectorFormulario.appendChild(opcionFormulario);

            const opcionFiltro = document.createElement("option");
            opcionFiltro.value = equipamiento.id;
            opcionFiltro.textContent = equipamiento.nombre;
            selectorFiltro.appendChild(opcionFiltro);
        });

    } catch (error) {
        console.error("Error al cargar equipamientos:", error);
        mostrarNotificacion(error.message, "error");
    }
}
function obtenerNombreEquipamiento(id) {
    const equipamiento = equipamientos.find(function (item) {
        return item.id === Number(id);
    });

    return equipamiento ? equipamiento.nombre : `ID ${id}`;
}

formulario.addEventListener("submit", async function (event) {
    event.preventDefault();

    const nombreSoli = document.getElementById("nombre_solicitante").value;
    const emailSoli = document.getElementById("email_solicitante").value;
    const fechaReserva = document.getElementById("fecha_reserva").value;
    const horaInicio = document.getElementById("hora_inicio").value;
    const horaFin = document.getElementById("hora_fin").value;
    const equipamiento = document.getElementById("equipamiento").value;

    const hoy = new Date();

    const fechaActual =
        `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;

    const horaActual =
        `${String(hoy.getHours()).padStart(2, "0")}:${String(hoy.getMinutes()).padStart(2, "0")}`;

    
    if (!fechaReserva) {
        mostrarNotificacion("Seleccione una fecha para la reserva", "advertencia");
        return;
    }

    if (fechaReserva < fechaActual) {
        mostrarNotificacion("No puede seleccionar una fecha anterior a la de hoy", "advertencia");
        return;
    }

    
    if (fechaReserva === fechaActual && horaInicio < horaActual) {
        mostrarNotificacion("No puede reservar para un horario que ya pasó", "advertencia");
        return;
    }


    if (horaInicio < "08:00" || horaInicio >= "22:00") {
        mostrarNotificacion("El horario de inicio debe estar entre las 08:00 y las 22:00", "advertencia");
        return;
    }

    if (horaFin <= "08:00" || horaFin > "22:00") {
        mostrarNotificacion("El horario de finalización debe estar entre las 08:00 y las 22:00", "advertencia");
        return;
    }

    const reserva = {
        nombre_solicitante: nombreSoli,
        email: emailSoli,
        fecha: fechaReserva,
        hora_inicio: horaInicio,
        hora_fin: horaFin,
        estado: reservaEnEdicion ? reservaEnEdicion.estado : "pendiente",
        equipamiento_id: Number(equipamiento)
    };

    try {
        const esEdicion = reservaEnEdicion !== null;

        const url = esEdicion ? `${URL_API}/${reservaEnEdicion.id}`: URL_API;
        const respuesta = await fetch(url, {
        method: esEdicion ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(reserva)
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.error || "No se pudo crear la reserva");
        }
        mostrarNotificacion(esEdicion ? "Reserva modificada correctamente" : "Reserva creada correctamente", "exito");
        
        cancelarEdicion();
        await cargarReservas();

    } catch (error) {
        console.error("Error al crear reserva:", error);
        mostrarNotificacion(error.message, "error");
    }
});


function mostrarReservas(listaReservas) {
    tablaReservas.innerHTML = "";

    listaReservas.forEach(function(reserva){
    const fila = document.createElement("tr");
    const fechaFormateada = new Date(reserva.fecha).toLocaleDateString("es-AR", {
    timeZone: "UTC"
    });
    fila.innerHTML = `
        <td>${reserva.nombre_solicitante}</td>
        <td>${reserva.email}</td>
        <td>${fechaFormateada}</td>
        <td>${reserva.hora_inicio.slice(0,5)}</td>
        <td>${reserva.hora_fin.slice(0,5)}</td>
        <td>${obtenerNombreEquipamiento(reserva.equipamiento_id)}</td>
        <td>${reserva.estado}</td>
        <td class="acciones-reserva">
        <button class="btn-editar" onclick="editarReserva(${reserva.id})">Editar</button>
        <button class="btn-eliminar" onclick="eliminarReserva(${reserva.id})">Eliminar</button></td>
    `;
    tablaReservas.appendChild(fila);
});
function editarReserva(id) {
    const reserva = reservas.find(function (item) {
        return item.id === id;
    });

    if (!reserva) {
        mostrarNotificacion("No se encontró la reserva", "error");
        return;
    }
    const ahora = new Date();
    const fechaActual = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000).toISOString().slice(0, 10); 
    const fechaReserva = reserva.fecha.slice(0, 10);
    const horaActual = ahora.toTimeString().slice(0, 5);

    if (fechaReserva < fechaActual) {
    mostrarNotificacion("No se pueden editar reservas pasadas", "advertencia");
    return;
    }
    if (fechaReserva === fechaActual && reserva.hora_fin.slice(0, 5) <= horaActual) {
    mostrarNotificacion("No se pueden editar reservas cuyo horario ya terminó", "advertencia");
    return;
    }


    reservaEnEdicion = reserva;
    document.getElementById("nombre_solicitante").value = reserva.nombre_solicitante;
    document.getElementById("email_solicitante").value = reserva.email;
    document.getElementById("fecha_reserva").value = reserva.fecha.slice(0, 10);
    document.getElementById("hora_inicio").value = reserva.hora_inicio.slice(0,5);
    document.getElementById("hora_fin").value = reserva.hora_fin.slice(0,5);
    document.getElementById("equipamiento").value = reserva.equipamiento_id;
    tituloFormulario.textContent = "Editar reserva";
    botonConfirmar.textContent = "Guardar cambios";
    botonCancelar.hidden = false;
    formulario.scrollIntoView({ behavior: "smooth" });
}
window.editarReserva = editarReserva;
    
}

async function eliminarReserva(id) {
    try {
const confirmar = confirm("¿Estás seguro de que querés eliminar esta reserva?");
if (!confirmar) {
    return;
}
const respuesta = await fetch(`${URL_API}/${id}`, {
    method: "DELETE"
});
if (!respuesta.ok) {
    throw new Error("Error al eliminar la reserva");
}
await cargarReservas();
    } catch (error) {
        console.error("Error:", error);
    }
}

function filtrarReservas() {
    const fechaSeleccionada = filtroFecha.value;
    const equipamientoSeleccionado = filtroEquipamiento.value;
    const estadoSeleccionado = filtroEstado.value;

    const reservasFiltradas = reservas.filter(function(reserva) {

        const coincideFecha =
            !fechaSeleccionada || reserva.fecha.slice(0, 10) === fechaSeleccionada;

        const coincideEquipamiento =
            !equipamientoSeleccionado ||
            String(reserva.equipamiento_id) === equipamientoSeleccionado;

        const coincideEstado =
            !estadoSeleccionado || reserva.estado === estadoSeleccionado;

        return coincideFecha && coincideEquipamiento && coincideEstado;
    });

    mostrarReservas(reservasFiltradas);
}

filtroFecha.addEventListener("change", filtrarReservas);
filtroEquipamiento.addEventListener("change", filtrarReservas);
filtroEstado.addEventListener("change", filtrarReservas);

async function cargarReservas() {
    try {
        const respuesta = await fetch(URL_API);
        if (!respuesta.ok) {
            throw new Error("Error al obtener las reservas");
        }

        const datos = await respuesta.json();

        reservas.length = 0;
        reservas.push(...datos);

        filtrarReservas();
        
    } catch (error) {
        console.error("Error:", error);
    }
}
cargarEquipamientos();
cargarReservas();
cargarHorarios();

