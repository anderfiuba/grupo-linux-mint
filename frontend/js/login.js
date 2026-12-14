
const URL = 'http://localhost:3000'

const formulario = document.getElementById('form-login')
const mensajeError = document.getElementById('mensaje-error')

const mostrarError = (mensaje) => {
    mensajeError.textContent = mensaje
    mensajeError.hidden = false
}

const iniciarSesion = async (credenciales) => {
    try {
        const respuesta = await fetch(`${URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(credenciales)
        })

        const datos = await respuesta.json()

        if (!respuesta.ok) {
            mostrarError(datos.error)
            return
        }

        window.location.href = '../index.html'
        sessionStorage.setItem('sesionActiva', 'true')

    } catch (error) {
        mostrarError('No se pudo conectar con el servidor')
    }
}

formulario.addEventListener('submit', (event) => {
    event.preventDefault()

    mensajeError.hidden = true

    const credenciales = {
        usuario: formulario.usuario.value.trim(),
        password: formulario.password.value
    }

    iniciarSesion(credenciales)
})
