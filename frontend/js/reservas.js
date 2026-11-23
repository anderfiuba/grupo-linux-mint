const URL_API = "http://localhost:3000/reservas";

const formulario = document.getElementById("form-reserva");

const tablaReservas = document.querySelector("#tabla_reservas tbody");

const filtroFecha = document.getElementById("filtro_fecha");

const filtroEquipamiento = document.getElementById("filtro_equipamiento");

const filtroEstado = document.getElementById("filtro_estado");

let reservas = [];

formulario.addEventListener("submit", async function (event) {
  event.preventDefault();
const nombreSoli = document.getElementById("nombre_solicitante").value;
const emailSoli = document.getElementById("email_solicitante").value;
const fechaReserva = document.getElementById("fecha_reserva").value;
const fechaIngresada = new Date(fechaReserva);
if (isNaN(fechaIngresada.getTime())) {
    alert("La fecha ingresada no es válida");
    return;
}
const hoy = new Date();
fechaIngresada.setHours(0, 0, 0, 0);
hoy.setHours(0, 0, 0, 0);
   
if (fechaIngresada.getTime() < hoy.getTime()) {
        alert("No podés reservar para una fecha anterior a hoy");
        return;
    }
const horaInicio = document.getElementById("hora_inicio").value;
const horaFin = document.getElementById("hora_fin").value;
const equipamiento = document.getElementById("equipamiento").value;

const reserva = {
    nombre_solicitante : nombreSoli,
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

function mostrarReservas() {
    tablaReservas.innerHTML = "";

    reservas.forEach(function(reserva){
    const fila = document.createElement("tr");
      
    fila.innerHTML = `
        <td>${reserva.nombre_solicitante}</td>
        <td>${reserva.email}</td>
        <td>${reserva.fecha}</td>
        <td>${reserva.hora_inicio}</td>
        <td>${reserva.hora_fin}</td>
        <td>${reserva.equipamiento_id}</td>
        <td>${reserva.estado}</td>
    `;
    tablaReservas.appendChild(fila);
    });
}

async function cargarReservas() {
    try {
        const respuesta = await fetch(URL_API);
        if (!respuesta.ok) {
            throw new Error("Error al obtener las reservas");
        }

        const datos = await respuesta.json();

        reservas.length = 0;
        reservas.push(...datos);

        mostrarReservas();
        
    } catch (error) {
        console.error("Error:", error);
    }
}
cargarReservas();
