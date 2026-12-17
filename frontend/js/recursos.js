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

const cargarHorarios = () => {
    const apertura = formDatos.horario_apertura
    const cierre = formDatos.horario_cierre

    for (let hora = 8; hora <= 22; hora++) {
        const horario = `${String(hora).padStart(2, '0')}:00`

        apertura.add(new Option(horario, horario))
        cierre.add(new Option(horario, horario))
    }
}

const actualizarHorariosCierre = () => {
    const apertura = formDatos.horario_apertura.value
    const cierre = formDatos.horario_cierre

    cierre.innerHTML = '<option value="">Seleccionar horario</option>'

    for (let hora = 8; hora <= 22; hora++) {
        const horario = `${String(hora).padStart(2, '0')}:00`

        if (!apertura || horario > apertura) {
            cierre.add(new Option(horario, horario))
        }
    }
}
formDatos.horario_apertura.addEventListener(
    'change',
    actualizarHorariosCierre
)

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
            <h3 class="nombre-laboratorio"></h3>
            <span class="muted direccion-laboratorio"></span>
            <div class="resource-meta">
              <span>Capacidad: <strong class="capacidad-laboratorio"></strong></span>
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
    const tarjeta = tabla_recursos.lastElementChild

    tarjeta.querySelector('.nombre-laboratorio').textContent = nombre

    tarjeta.querySelector('.direccion-laboratorio').textContent = direccion

    tarjeta.querySelector('.capacidad-laboratorio').textContent = capacidad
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
    try {
        const respuesta = await fetch(`${URL}/laboratorios`)

        if (!respuesta.ok) {
            alert('Error al obtener laboratorios')
            return
        }

        laboratorios = await respuesta.json()

        rellenarTabla(laboratorios)

    } catch (error) {
        alert('No se pudo conectar con el servidor')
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
    try {
        const respuesta = await fetch(`${URL}/laboratorios`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(laboratorio)
        })

        if (!respuesta.ok) {
            const datos = await respuesta.json()
            alert(datos.error || 'Error al crear laboratorio')
            return
        }

        ocultarFormulario()
        busqueda.value = ''
        await rellenarRecursos()

    } catch (error) {
        alert('No se pudo conectar con el servidor')
    }
}

const editarLaboratorio = async (id) => {
    try {
        const respuesta = await fetch(`${URL}/laboratorios/${id}`)

        if (!respuesta.ok) {
            const datos = await respuesta.json()
            alert(datos.error || 'Error al obtener laboratorio')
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

            actualizarHorariosCierre()

        formDatos.horario_cierre.value =
            laboratorio.horario_cierre.slice(0, 5)

        mostrarFormulario()

    } catch (error) {
        alert('No se pudo conectar con el servidor')
    }
}

const modificarLaboratorio = async (id, laboratorio) => {
    try {
        const respuesta = await fetch(`${URL}/laboratorios/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(laboratorio)
        })

        if (!respuesta.ok) {
            const datos = await respuesta.json()
            alert(datos.error || 'Error al modificar laboratorio')
            return
        }

        ocultarFormulario()
        busqueda.value = ''
        await rellenarRecursos()

    } catch (error) {
        alert('No se pudo conectar con el servidor')
    }
}

const eliminarLaboratorio = async (id) => {
    const confirmar = confirm(
        '¿Estás seguro de que querés eliminar este laboratorio?'
    )

    if (!confirmar) {
        return
    }

    try {
        const respuesta = await fetch(`${URL}/laboratorios/${id}`, {
            method: 'DELETE'
        })

        if (!respuesta.ok) {
            const datos = await respuesta.json()
            alert(datos.error || 'Error al eliminar laboratorio')
            return
        }

        if (laboratorioEditado === id) {
            ocultarFormulario()
        }

        busqueda.value = ''
        await rellenarRecursos()

    } catch (error) {
        alert('No se pudo conectar con el servidor')
    }
}

const validarLaboratorio = (laboratorio) => {
    if (!laboratorio.nombre || !laboratorio.edificio) {
        alert('Completá los campos obligatorios')
        return false
    }

    if (!Number.isInteger(laboratorio.aula)) {
        alert('El aula debe ser un número entero')
        return false
    }

    if (!Number.isInteger(laboratorio.capacidad) ||
        laboratorio.capacidad <= 0) {
        alert('La capacidad debe ser un número entero mayor a cero')
        return false
    }

    if (!laboratorio.horario_apertura || !laboratorio.horario_cierre) {
        alert('Completá los horarios del laboratorio')
        return false
    }

    if (laboratorio.horario_apertura >= laboratorio.horario_cierre) {
        alert('El horario de cierre debe ser posterior al de apertura')
        return false
    }

    return true
}

btnAgregar.addEventListener("click", nuevoLaboratorio);
btnCerrar.addEventListener("click", ocultarFormulario);
btnCancelar.addEventListener("click", ocultarFormulario);

busqueda.addEventListener('input', () => {
    const nombre = busqueda.value.trim().toLowerCase()
    const data = buscarRecursos(nombre)

    rellenarTabla(data)
})

formDatos.addEventListener('submit', async (event) => {
    event.preventDefault()

    const laboratorio = {
        nombre: formDatos.nombre.value.trim(),
        edificio: formDatos.edificio.value.trim(),
        aula: Number(formDatos.aula.value),
        capacidad: Number(formDatos.capacidad.value),
        horario_apertura: formDatos.horario_apertura.value,
        horario_cierre: formDatos.horario_cierre.value
    }

    if (!validarLaboratorio(laboratorio)) {
        return
    }

    const btnGuardar = formDatos.querySelector('button[type="submit"]')

    btnGuardar.disabled = true

    try {
        if (laboratorioEditado === null) {
            await crearLaboratorio(laboratorio)
        } else {
            await modificarLaboratorio(laboratorioEditado, laboratorio)
        }
    } finally {
        btnGuardar.disabled = false
    }
})

cargarHorarios()
actualizarHorariosCierre()
rellenarRecursos()








