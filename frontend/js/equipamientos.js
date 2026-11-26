const URL = 'http://localhost:3000'

const tablaEquipos = document.getElementById('tabla-equipos')

const rellenarStat = (id_label, value) => { 
    const label = document.getElementById(id_label)
    label.textContent = value
}

const llenarStats = async () => {
    let data = await fetch(`${URL}/equipamientos`)
    data = await data.json()

    let operativos = 0;

    tablaEquipos.innerHTML = ''

    data.forEach((equipo) => {
        insertarEquipo(equipo.nombre, equipo.id, equipo.estado)
        if(equipo.estado !== 'mantenimiento'){
            operativos++;
        }
    })
    rellenarStat('label-stats-totales', data.length)
    rellenarStat('label-stats-operativos', operativos)
}

const insertarEquipo = (nombre, id, estado) =>{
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
                      <strong>${nombre}</strong>
                    </div>
                  </td>
                  <td>${id}</td>
                  <td>
                  <span 
                  class="status ${estado == 'mantenimiento' ? 'cancelled':'confirmed'}">
                  ${estado}</span>
                  </td>
                  <td><a class="action-link" href="#">Editar</a></td>
                </tr>
    `
}

llenarStats()
