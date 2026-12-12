const URL = 'http://localhost:3000'

const searchParams = new URLSearchParams(window.location.search);
const id = searchParams.get("id");

const btn_eliminar = document.getElementById('btn-eliminar')
const formDatos = document.getElementById('form-editar')

const eliminarEquipamiento = async () => {
    try {
        const confirmacion =confirm("quieres eliminar este equipaminto?")
        if(!confirmacion){
            return
        }
    let respuesta = await fetch(`http://localhost:3000/equipamientos/${id}`, {
        method: 'DELETE'
    })

    respuesta = await respuesta.json()

    if(respuesta.error) {
        throw new Error(respuesta.error)
    }
        else{
            alert(respuesta.mensaje)
            window.location = 'http://localhost:8000/pages/equipamientos.html'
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

    const lab_name = document.getElementById('ubicacion')

    await llenarOptionsLaboratorio(lab_name)
    insertarDatos(equipo, lab_name)
}

const llenarOptionsLaboratorio = async(select) => {
    let laboratorios = await fetch(`${URL}/laboratorios`)
    laboratorios = await laboratorios.json()

    laboratorios.forEach((lab) => {
        let option = new Option(lab.nombre, lab.id)
        select.appendChild(option)
    })
}

const insertarDatos = (equipo, lab_name) => {
    const nombre = document.getElementById('nombre-equipo')
    const codigo = document.getElementById('codigo')
    const estado = document.getElementById('estado-equipo')
    const tipo = document.getElementById('tipo')
    const marca = document.getElementById('marca')
    const lab_id = document.getElementById('lab-id')


    nombre.value = equipo.nombre
    codigo.textContent = equipo.id
    estado.value = equipo.estado.toLowerCase()
    estado.className += equipo.estado.toLowerCase() == 'mantenimiento' ? ' cancelled' : ' confirmed';

    marca.value= equipo.marca

    tipo.value = equipo.tipo.toLowerCase()
    lab_id.textContent = equipo.laboratorio_id

    lab_name.value = equipo.laboratorio_id

}

const editarEquipo = async(equipo)=> {
    try{
        const confirmacion =confirm("quieres editar este equipaminto?")
        if(!confirmacion){
            return
        }
        let respuesta = await fetch(`${URL}/equipamientos/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(equipo)
        })
        respuesta = await respuesta.json()

        if(respuesta.error){
            throw new Error(respuesta.error)
        } else{
            alert("El equipo se edito con exito")
        }
    }
    catch (err){
        alert("ERROR: ", err)
    }
}

btn_eliminar.addEventListener('click', eliminarEquipamiento)

formDatos.laboratorio.addEventListener('change', (e) => {
    const lab_id = document.getElementById('lab-id') 
    lab_id.innerText = e.target.value
})

formDatos.estado.addEventListener('change', (e) =>{
    const clase = e.target.value == 'mantenimiento'? 'cancelled':'confirmed'
    e.target.className = `status ${clase}`
})
//evita que se adite el equipo al apretar enter
formDatos.addEventListener('keydown', (e)=>{
    if(e.key ==='Enter'){ 
        e.preventDefault()
    }
})

formDatos.addEventListener('submit', (e) => {
    if(e.target.keyDown == 'Enter'){
        e.preventDefault()
        return
    }
    e.preventDefault()
    const equipo = {
        nombre: formDatos.nombre.value.trim(),
        tipo: formDatos.tipo.value,
        marca: formDatos.marca.value.trim(),
        estado: formDatos.estado.value,
        laboratorio_id: Number(formDatos.laboratorio.value)
    }
    editarEquipo(equipo)
})

cargarEquipo()
