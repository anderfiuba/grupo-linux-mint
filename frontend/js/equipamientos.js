const URL = 'http://localhost:3000'

const btnAgregar = document.getElementById("btn-agregar-equipo");
const btnCerrar = document.getElementById("btn-cerrar-formulario");
const btnCancelar = document.getElementById("btn-cancelar-equipo");

const formulario = document.getElementById("form-equipo");
const formDatos = document.getElementById("form-agregar-equipo");

const selectLabs = document.getElementById('laboratorio_id')

const tablaEquipos = document.getElementById('tabla-equipos')
const busqueda = document.getElementById('busqueda')
const botonBusqueda = document.getElementById('boton-busqueda')
const filtroTipo = document.getElementById('filtro-tipo')
const filtroEstado = document.getElementById('filtro-estado')
const filtroLabs = document.getElementById('filtro-laboratorio')


let data;

const rellenarStat = (id_label, value) => { 
    const label = document.getElementById(id_label)
    label.textContent = value
}

const llenarStatsEquiposFiltros = async () => {
    try {

    data = await fetch(`${URL}/equipamientos`)

    if(!data.ok){
        console.log(data);
        throw new Error(data.mensaje)
    }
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

    catch(e){
        console.error(e)
    }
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
                  <td><a class="action-link" href="detalle-equipamiento.html?id=${equipo.id}">Editar</a></td>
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

const buscarFiltros = (nombre, tipo, estado, lab_id) =>  {
    tablaEquipos.innerHTML = ''
    data.forEach((equipo) => {
        let coincideNombreId = false
        const coincideTipo = equipo.tipo == tipo || tipo == 'todos'
        const coincideEstado = equipo.estado == estado || estado == 'todos'
        const coincideLab = Number(equipo.laboratorio_id) == Number(lab_id) || lab_id == '-1'

        if(isNaN(nombre) || !nombre){ //no es un numero
            if(equipo.nombre.toLowerCase().includes(nombre.toLowerCase())){
                coincideNombreId = true;
            }
        }
        else if(equipo.id === Number(nombre)){
            coincideNombreId = true
        }

        if(coincideTipo && coincideEstado && coincideNombreId && coincideLab){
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

const mostrarLoader = () => {
    const loader = document.getElementById('loader')
    loader.showModal()
}
const ocultarLoader = () => {
    const loader = document.getElementById('loader')
    loader.close()
}

botonBusqueda.addEventListener('click', ()=>{
    buscarFiltros(busqueda.value, filtroTipo.value, filtroEstado.value, filtroLabs.value)
})

busqueda.addEventListener('keyup', (e) => {
    buscarFiltros(e.target.value, filtroTipo.value, filtroEstado.value)
})

llenarStatsEquiposFiltros()

const llenarOptionsLaboratorio = async() => {
    try {

    let laboratorios = await fetch(`${URL}/laboratorios`)

    if(!laboratorios.ok){
        throw new Error(laboratorios.mensaje)
    }
    laboratorios = await laboratorios.json()
    laboratorios.forEach((lab) => {
        const option_a = new Option(lab.nombre, lab.id)
        filtroLabs.appendChild(option_a)
        const option_b = new Option(lab.nombre, lab.id)
        selectLabs.appendChild(option_b)
    })
    }
    catch (e){
        console.error(e)
    }
}

llenarOptionsLaboratorio()

const crearEquipo = async (equipo) => {
    try {

    mostrarLoader()
    let datos = await fetch(`${URL}/equipamientos`, {
        method: 'POST',
        headers:{
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(equipo)
    })

    datos = await datos.json()

    if (!datos.ok) {
        throw new Error(datos.mensaje);
    }

    insertarEquipo(datos)
    data.push(equipo)
    ocultarFormulario()
    llenarStatsEquiposFiltros()
    ocultarLoader()
    }
    catch (e){
        console.error(e)
    }
}

function mostrarFormulario() {
    formulario.hidden = false;
    formulario.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function ocultarFormulario() {
    formulario.hidden = true;
    formDatos.reset();
}

btnAgregar.addEventListener("click", mostrarFormulario);
btnCerrar.addEventListener("click", ocultarFormulario);
btnCancelar.addEventListener("click", ocultarFormulario);

formDatos.addEventListener("submit", (event) => {
    event.preventDefault();

    const equipo = {
        nombre: formDatos.nombre.value.trim(),
        tipo: formDatos.tipo.value,
        marca: formDatos.marca.value.trim(),
        estado: formDatos.estado.value,
        laboratorio_id: Number(formDatos.laboratorio_id.value)
    };

    crearEquipo(equipo)
    // Acá conectaremos el POST a tu API.

});





