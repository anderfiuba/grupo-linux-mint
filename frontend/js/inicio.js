const URL_BACK = 'http://localhost:3000'



let fecha = new Date()
let anio = fecha.getFullYear()
let dia = String(fecha.getDate()).padStart(2, '0');
let mes = String(fecha.getMonth() + 1).padStart(2, '0')
let fechaFormateada = `${anio}-${mes}-${dia}`

const rellenarTotales = async () => {
    const label = document.getElementById('reservas-totales')
    let data = await fetch(`${URL_BACK}/reservas`)
    data = await data.json()
    label.textContent = data.length
}

const rellenarReservas = async () => {
    const label = document.getElementById('reservas-hoy');
    let url = `${URL_BACK}/reservas?fecha=${fechaFormateada}`

    let data = await fetch(url)
    data = await data.json()

    label.textContent = data.length;
}

const rellenarLabs = async () => {
    const label = document.getElementById('laboratorios');
    let url = `${URL_BACK}/laboratorios`

    let data = await fetch(url)
    data = await data.json()

    label.textContent = data.length; 
}

const rellenarMantenimiento = async () => {
    const label = document.getElementById('equipos-mantenimiento');
    let url = `${URL_BACK}/equipamientos`

    let data = await fetch(url)
    data = await data.json()

    let equiposEnMantenimiento =0;
    
    data.forEach((equipo) => {
        if (equipo.estado == 'mantenimiento') {
            equiposEnMantenimiento++;
        }
    })

    label.textContent = equiposEnMantenimiento; 
}

const rellenarStats = () => {
    rellenarReservas()
    rellenarTotales()
    rellenarLabs()
    rellenarMantenimiento()
}





const insertarReserva = (hora, titulo, direccion) =>{
    let reservas = document.querySelector('.reservation-list')
/*
    let card = `
    <div class='reservation-item'>
        <div class='date-box'>
            <strong>${hora}</strong>
        </div>
        <div class='reservation-info'>
            <strong>${titulo}</strong>
            <span>${direccion}</span>
        </div>
    </div>
    `
        */
const card = document.createElement('div');
  card.className = 'reservation-item';

  // 2. Crear la caja de la fecha/hora
  const dateBox = document.createElement('div');
  dateBox.className = 'date-box';
  
  const strongHora = document.createElement('strong');
  strongHora.textContent = hora; // Seguro: inserta texto puro
  dateBox.appendChild(strongHora);

  // 3. Crear la caja de información
  const infoBox = document.createElement('div');
  infoBox.className = 'reservation-info';

  const strongTitulo = document.createElement('strong');
  strongTitulo.textContent = titulo; // Seguro

  const spanDireccion = document.createElement('span');
  spanDireccion.textContent = direccion; // Seguro

  infoBox.append(strongTitulo, spanDireccion);

  // 4. Armar la tarjeta completa
  card.append(dateBox, infoBox);
    reservas.appendChild(card)
}

const obtenerEquipo = async(id) => { 
    let equipo = await fetch(`${URL_BACK}/equipamientos/${id}`)
    equipo = await equipo.json()

    return equipo
}

const rellenarProximasReservas = async () => {
   let reservas = await fetch(`${URL_BACK}/reservas`) 
    reservas = await reservas.json()

    let fecha = new Date()

    reservas.forEach(async (reserva) => {
        if(reserva.fecha.slice(0, -14) == fechaFormateada) {

            const horas = String(fecha.getHours()).padStart(2, "0");
            if (reserva.hora_inicio > `${horas}:00:00`){
                let equipo = await obtenerEquipo(reserva.equipamiento_id)
                insertarReserva(reserva.hora_inicio.slice(0, -3), equipo.nombre, reserva.nombre_solicitante)
            }
        }
    })
}

rellenarProximasReservas()
rellenarStats()




























