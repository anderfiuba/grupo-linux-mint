const URL_BACK = 'http://localhost:3000'

const reservasHoy = document.getElementById('reservas-hoy');


const rellenarReservas = async () => {
    let fecha = new Date()
    let anio = fecha.getFullYear()
    let dia = String(fecha.getDate()).padStart(2, '0');
    let mes = String(fecha.getMonth() + 1).padStart(2, '0')

    let fechaFormateada = `${anio}-${mes}-${dia}`
    console.log(fechaFormateada)
    let url = `${URL_BACK}/reservas?fecha=${fechaFormateada}`

    let data = await fetch(url)
    data = await data.json()

    reservasHoy.textContent = data.length;
    console.log(data)
}

const rellenarStats = () => {
    rellenarReservas()
}

rellenarStats()
