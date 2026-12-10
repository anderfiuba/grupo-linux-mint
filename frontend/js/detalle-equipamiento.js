const URL = 'http://localhost:3000'

const searchParams = new URLSearchParams(window.location.search);
const id = searchParams.get("id");

const btn_eliminar = document.getElementById('btn-eliminar')

const eliminarEquipamiento = async () => {
    try {
    let respuesta = await fetch(`http://localhost:3000/equipamientos/${id}`, {
        method: 'DELETE'
    })

    respuesta = await respuesta.json()

    if(respuesta.error) {
        throw new Error(respuesta.error)
    }
        else{
            console.log(respuesta)
            alert(respuesta.message)
            window.location = 'http://localhost:8000/equipamientos'
        }
    }
    catch (error){
        alert(error)

    }
}

const cargarEquipo = async () => {
    const data = await fetch(`http://localhost:3000/equipamientos/${id}`)
    const equipo = await data.json()

    const lab_data = await fetch(`http://localhost:3000/laboratorios/${equipo.laboratorio_id}`)
    const lab = await lab_data.json()

    insertarDatos(equipo, lab.nombre)
}

const insertarDatos = (equipo, ubicacion) => {
    const nombre = document.getElementById('nombre-equipo')
    const codigo = document.getElementById('codigo')
    const estado = document.getElementById('estado-equipo')
    const tipo = document.getElementById('tipo')
    const marca = document.getElementById('marca')
    const lab_id = document.getElementById('lab-id')
    const lab_name = document.getElementById('ubicacion')


    nombre.textContent = equipo.nombre
    codigo.textContent = equipo.id
    estado.textContent = equipo.estado
    estado.className += equipo.estado == 'mantenimiento' ? 'cancelled' : 'confirmed';

    tipo.textContent = equipo.tipo
    marca.textContent = equipo.marca
    lab_id.textContent = equipo.laboratorio_id

    lab_name.textContent = ubicacion
}

btn_eliminar.addEventListener('click', eliminarEquipamiento)

cargarEquipo()
