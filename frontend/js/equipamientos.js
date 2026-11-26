const URL = 'http://localhost:3000'

const stat_totales = document.getElementById('label-stats-totales')
const stat_operativos = document.getElementById('label-stats-operativos')

const rellenarStat = (id_label, value) => { 
    const label = document.getElementById(id_label)
    label.textContent = value
}

const llenarStats = async () => {
    let data = await fetch(`${URL}/equipamientos`)
    data = await data.json()

    let operativos = 0;


    data.forEach((equipo) => {
        if(equipo.estado !== 'mantenimiento'){
            operativos++;
        }
    })
    rellenarStat('label-stats-totales', data.length)
    rellenarStat('label-stats-operativos', operativos)
}

llenarStats()
