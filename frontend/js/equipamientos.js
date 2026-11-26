const URL = 'http://localhost:3000'

const tablaEquipos = document.getElementById('tabla-equipos')
const busqueda = document.getElementById('busqueda')
const botonBusqueda = document.getElementById('boton-busqueda')
const filtroTipo = document.getElementById('filtro-tipo')
const filtroEstado = document.getElementById('filtro-estado')

let data;

const rellenarStat = (id_label, value) => { 
    const label = document.getElementById(id_label)
    label.textContent = value
}

const llenarStatsEquiposFiltros = async () => {
    data = await fetch(`${URL}/equipamientos`)
    data = await data.json()

    let tipos = []
    let operativos = 0;

    tablaEquipos.innerHTML = ''

    data.forEach((equipo) => {
        insertarEquipo(equipo)
        if(equipo.estado !== 'mantenimiento'){
            operativos++;
        }
        if(!tipos.includes(equipo.tipo)){
            tipos.push(equipo.tipo)
            agregarFiltroTipos(equipo.tipo)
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
/*
const buscarNombreCodigo = async (condicion) =>{
    tablaEquipos.innerHTML = ''
    data.forEach((equipo) => {
        if(isNaN(condicion) || !condicion){ //no es un numero
            if(equipo.nombre.toLowerCase().includes(condicion.toLowerCase())){
                insertarEquipo(equipo)
            }
        }
        else if(equipo.id === Number(condicion)){
            insertarEquipo(equipo)
        }
    })
}
*/

const agregarFiltroTipos = (tipo) => {
    const option = new Option(tipo, tipo) 

    filtroTipo.appendChild(option)
}

const buscarFiltros = async (nombre, tipo, estado) =>  {
    tablaEquipos.innerHTML = ''
    data.forEach((equipo) => {
        let coincideNombreId = false
        const coincideTipo = equipo.tipo == tipo || tipo == 'todos'
        const coincideEstado = equipo.estado == estado || estado == 'todos'

        if(isNaN(nombre) || !nombre){ //no es un numero
            if(equipo.nombre.toLowerCase().includes(nombre.toLowerCase())){
                coincideNombreId = true;
            }
        }
        else if(equipo.id === Number(condicion)){
            coincideNombreId = true
        }

        if(coincideTipo && coincideEstado && coincideNombreId){
            insertarEquipo(equipo)
        }
    })
}
/*
busqueda.addEventListener('keydown', (e) => {
    if(e.key == 'Enter'){
       buscarNombreCodigo(busqueda.value) 
    }
})
*/

botonBusqueda.addEventListener('click', ()=>{
    buscarFiltros(busqueda.value, filtroTipo.value, filtroEstado.value)
})

llenarStatsEquiposFiltros()







