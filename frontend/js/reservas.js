const URL_API = "http://localhost:3000/reservas";
const URL_EQUIPAMIENTOS = "http://localhost:3000/equipamientos";

const formulario = document.getElementById("form-reserva");

const tablaReservas = document.querySelector("#tabla_reservas tbody");

const filtroFecha = document.getElementById("filtro_fecha");

const filtroEquipamiento = document.getElementById("filtro_equipamiento");

const filtroEstado = document.getElementById("filtro_estado");

let reservas = [];

async function cargarEquipamientos() {
    try {
        const respuesta = await fetch(URL_EQUIPAMIENTOS);

        if (!respuesta.ok) {
            throw new Error("Error al obtener los equipamientos");
        }

        const equipamientos = await respuesta.json();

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
        alert(error.message);
    }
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
        alert("Tenés que ingresar una fecha");
        return;
    }

    if (fechaReserva < fechaActual) {
        alert("No podés reservar para una fecha anterior a hoy");
        return;
    }

    
    if (fechaReserva === fechaActual && horaInicio < horaActual) {
        alert("No podés reservar para un horario que ya pasó");
        return;
    }


    if (horaInicio < "08:00" || horaInicio >= "22:00") {
        alert("El horario de inicio debe estar entre las 08:00 y las 22:00");
        return;
    }

    if (horaFin <= "08:00" || horaFin > "22:00") {
        alert("El horario de finalización debe estar entre las 08:00 y las 22:00");
        return;
    }

    const reserva = {
        nombre_solicitante: nombreSoli,
        email: emailSoli,
        fecha: fechaReserva,
        hora_inicio: horaInicio,
        hora_fin: horaFin,
        estado: "pendiente",
        equipamiento_id: Number(equipamiento)
    };

    try {
        const respuesta = await fetch(URL_API, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(reserva)
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.error || "No se pudo crear la reserva");
        }

        formulario.reset();
        await cargarReservas();

    } catch (error) {
        console.error("Error al crear reserva:", error);
        alert(error.message);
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
        <td>${reserva.equipamiento_id}</td>
        <td>${reserva.estado}</td>
    `;
    tablaReservas.appendChild(fila);
    });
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
