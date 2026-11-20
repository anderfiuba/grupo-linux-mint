/*
const reservasHoy = document.getElementById('reservas-hoy');
const reservasTotales = document.getElementById('reservas-totales')


const rellenarTotales = async () => {
    let data = await fetch(`${URL_BACK}/reservas`)
    data = await data.json()
    reservasTotales.textContent = data.length
}

const rellenarReservas = async () => {
    let fecha = new Date()
    let anio = fecha.getFullYear()
    let dia = String(fecha.getDate()).padStart(2, '0');
    let mes = String(fecha.getMonth() + 1).padStart(2, '0')

    let fechaFormateada = `${anio}-${mes}-${dia}`
    let url = `${URL_BACK}/reservas?fecha=${fechaFormateada}`

    let data = await fetch(url)
    data = await data.json()

    reservasHoy.textContent = data.length;
}

const rellenarStats = () => {
    rellenarReservas()
    rellenarTotales()
}

rellenarStats()
*/
const URL_BACK = 'http://localhost:3000'
