const URL = 'http://localhost:3000'

const tabla_recursos = document.querySelector('.resource-grid')
const recursos_encontrados = document.getElementById('encontrados')
const busqueda = document.getElementById('busqueda') 

const btnAgregar = document.getElementById('btn-agregar-laboratorio')
const btnCerrar = document.getElementById('btn-cerrar-formulario')
const btnCancelar = document.getElementById('btn-cancelar-laboratorio')

const formulario = document.getElementById('form-laboratorio')
const formDatos = document.getElementById('form-datos-laboratorio')

const insertarRecurso = (nombre, direccion, capacidad) => {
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
            <a class="btn" href="reservas.html">Ver disponibilidad</a>
          </article>
    `
}

const rellenarTabla = (data) =>{

    recursos_encontrados.textContent = data.length
    tabla_recursos.innerHTML = ''

    data.forEach((recurso) => {
        let direccion = `${recurso.edificio} - ${recurso.aula}`
        insertarRecurso(recurso.nombre, direccion, recurso.capacidad)
    })
}

const buscarRecursos = async (nombre) => {
    let data = await fetch(`${URL}/laboratorios`)    
    data = await data.json()

    resultado = []

    data.forEach((recurso) => {
        if(recurso.nombre.toLowerCase().includes(nombre)) {
            resultado.push(recurso)
        }
    })

    return resultado
}

const rellenarRecursos = async () => {
    let data = await fetch(`${URL}/laboratorios`)
    data = await data.json()

    rellenarTabla(data)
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

busqueda.addEventListener('keydown', async(e) => {
    if (e.key == 'Enter') {
        let data = await buscarRecursos(busqueda.value.toLowerCase())
        rellenarTabla(data)
    }
})

rellenarRecursos()








