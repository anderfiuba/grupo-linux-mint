const URL = 'http://localhost:3000'

const tabla_recursos = document.querySelector('.resource-grid')
const recursos_encontrados = document.getElementById('encontrados')
const busqueda = document.getElementById('busqueda') 

const btnAgregar = document.getElementById('btn-agregar-laboratorio')
const btnCerrar = document.getElementById('btn-cerrar-formulario')
const btnCancelar = document.getElementById('btn-cancelar-laboratorio')

const formulario = document.getElementById('form-laboratorio')
const formDatos = document.getElementById('form-datos-laboratorio')

let laboratorios = []
let laboratorioEditado = null

const tituloFormulario = document.getElementById('titulo-formulario')

const insertarRecurso = (id, nombre, direccion, capacidad) => {
    tabla_recursos.innerHTML += `
          <article class="card resource-card">
            <div class="resource-card-top">
              <div class="resource-illustration">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <rect x="3" y="4" width="18" height="13" rx="2" />
                  <path d="M8 21h8M12 17v4M7 8h4M7 12h10" />
                </svg>
              </div>
            </div>
            <h3>${nombre}</h3>
            <span class="muted">${direccion}</span>
            <div class="resource-meta">
              <span>Capacidad: <strong>${capacidad}</strong></span
            </div>

            <a class="btn" href="reservas.html">
              Ver disponibilidad
            </a>

            <button
              type="button"
              class="btn secondary"
              onclick="editarLaboratorio(${id})"
            >
              Editar
          </button>

          <button
            type="button"
            class="btn secondary"
            onclick="eliminarLaboratorio(${id})"
          >
            Eliminar
          </button>

          </article>
    `
}

const rellenarTabla = (data) => {
    recursos_encontrados.textContent = data.length
    tabla_recursos.innerHTML = ''

    data.forEach((recurso) => {
        let direccion = `${recurso.edificio} - ${recurso.aula}`

        insertarRecurso(
            recurso.id,
            recurso.nombre,
            direccion,
            recurso.capacidad
        )
    })
}

const buscarRecursos = (nombre) => {
    const resultado = []

    laboratorios.forEach((recurso) => {
        if (recurso.nombre.toLowerCase().includes(nombre)) {
            resultado.push(recurso)
        }
    })

    return resultado
}

const rellenarRecursos = async () => {
    const respuesta = await fetch(`${URL}/laboratorios`)
    laboratorios = await respuesta.json()

    rellenarTabla(laboratorios)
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

    laboratorioEditado = null;
    tituloFormulario.textContent = 'Nuevo laboratorio';
}

function nuevoLaboratorio() {
    laboratorioEditado = null;
    formDatos.reset();

    tituloFormulario.textContent = 'Nuevo laboratorio';

    mostrarFormulario();
}

const crearLaboratorio = async (laboratorio) => {
    const respuesta = await fetch(`${URL}/laboratorios`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(laboratorio)
    })

    if (!respuesta.ok) {
        alert('Error al crear laboratorio')
        return
    }

    ocultarFormulario()

    busqueda.value = ''
    await rellenarRecursos()
}

const editarLaboratorio = async (id) => {
    const respuesta = await fetch(`${URL}/laboratorios/${id}`)

    if (!respuesta.ok) {
        alert('Error al obtener laboratorio')
        return
    }

    const laboratorio = await respuesta.json()

    laboratorioEditado = id

    tituloFormulario.textContent = 'Editar laboratorio'

    formDatos.nombre.value = laboratorio.nombre
    formDatos.edificio.value = laboratorio.edificio
    formDatos.aula.value = laboratorio.aula
    formDatos.capacidad.value = laboratorio.capacidad

    formDatos.horario_apertura.value =
        laboratorio.horario_apertura.slice(0, 5)

    formDatos.horario_cierre.value =
        laboratorio.horario_cierre.slice(0, 5)

    mostrarFormulario()
}

const modificarLaboratorio = async (id, laboratorio) => {
    const respuesta = await fetch(`${URL}/laboratorios/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(laboratorio)
    })

    if (!respuesta.ok) {
        alert('Error al modificar laboratorio')
        return
    }

    ocultarFormulario()
    busqueda.value = ''
    await rellenarRecursos()
}

const eliminarLaboratorio = async (id) => {
    const confirmar = confirm(
        '¿Estás seguro de que querés eliminar este laboratorio?'
    )

    if (!confirmar) {
        return
    }

    const respuesta = await fetch(`${URL}/laboratorios/${id}`, {
        method: 'DELETE'
    })

    if (!respuesta.ok) {
        alert('Error al eliminar laboratorio')
        return
    }

    if (laboratorioEditado === id) {
        ocultarFormulario()
    }

    busqueda.value = ''
    await rellenarRecursos()
}

btnAgregar.addEventListener("click", nuevoLaboratorio);
btnCerrar.addEventListener("click", ocultarFormulario);
btnCancelar.addEventListener("click", ocultarFormulario);

busqueda.addEventListener('input', () => {
    const nombre = busqueda.value.trim().toLowerCase()
    const data = buscarRecursos(nombre)

    rellenarTabla(data)
})

formDatos.addEventListener('submit', (event) => {
    event.preventDefault()

    const laboratorio = {
        nombre: formDatos.nombre.value.trim(),
        edificio: formDatos.edificio.value.trim(),
        aula: Number(formDatos.aula.value),
        capacidad: Number(formDatos.capacidad.value),
        horario_apertura: formDatos.horario_apertura.value,
        horario_cierre: formDatos.horario_cierre.value
    }

    if (laboratorioEditado === null) {
        crearLaboratorio(laboratorio)
    } else {
        modificarLaboratorio(laboratorioEditado, laboratorio)
    }
})

rellenarRecursos()








