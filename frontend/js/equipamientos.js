const URL = 'http://localhost:3000'

const tablaEquipos = document.getElementById('tabla-equipos')
const busqueda = document.getElementById('busqueda')

const rellenarStat = (id_label, value) => { 
    const label = document.getElementById(id_label)
    label.textContent = value
}

const llenarStatsEquipos = async () => {
    let data = await fetch(`${URL}/equipamientos`)
    data = await data.json()

    let operativos = 0;

    tablaEquipos.innerHTML = ''

    data.forEach((equipo) => {
        insertarEquipo(equipo)
        if(equipo.estado !== 'mantenimiento'){
            operativos++;
        }
    })
    rellenarStat('label-stats-totales', data.length)
    rellenarStat('label-stats-operativos', operativos)
}

const insertarEquipo = (equipo) =>{
    tablaEquipos.innerHTML += `
                <tr>
                  <td>
                    <div class="table-item">
                      <div class="resource-symbol">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.8"
                        >
                          <rect x="4" y="3" width="16" height="14" rx="2" />
                          <path d="M2 21h20M8 17l-1 4M16 17l1 4" />
                        </svg>
                      </div>
                      <strong>${equipo.nombre}</strong>
                    </div>
                  </td>
                  <td>${equipo.id}</td>
                  <td>${equipo.tipo}</td>
                  <td>
                  <span 
                  class="status ${equipo.estado == 'mantenimiento' ? 'cancelled':'confirmed'}">
                  ${equipo.estado}</span>
                  </td>
                  <td><a class="action-link" href="#">Editar</a></td>
                </tr>
    `
}

const buscarEquipos = async (condicion) =>{
    let data = await fetch(`${URL}/equipamientos`)
    data = await data.json()

    tablaEquipos.innerHTML = ''
    data.forEach((equipo) => {
        if(isNaN(condicion) || !condicion){ //no es un numero
            if(equipo.nombre.toLowerCase().includes(condicion.toLowerCase())){
                insertarEquipo(equipo)
            }
        }
        else {
            if(equipo.id === Number(condicion)){
                insertarEquipo(equipo)
            }
        }
    })
}

busqueda.addEventListener('keydown', (e) => {
    if(e.key == 'Enter'){
       buscarEquipos(busqueda.value) 
    }
})

llenarStatsEquipos()







