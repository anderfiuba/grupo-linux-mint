const URL = 'http://localhost:3000'

const tabla_recursos = document.querySelector('.resource-grid')
const recursos_encontrados = document.getElementById('encontrados')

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

const rellenarRecursos = async () =>{
    let data = await fetch(`${URL}/laboratorios`)
    data = await data.json()

    recursos_encontrados.textContent = data.length

    data.forEach((recurso) => {
        let direccion = `${recurso.edificio} - ${recurso.aula}`
        insertarRecurso(recurso.nombre, direccion, recurso.capacidad)
    })
}

rellenarRecursos()
