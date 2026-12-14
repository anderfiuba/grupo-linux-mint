
const sesionActiva = sessionStorage.getItem('sesionActiva')

if (sesionActiva !== 'true') {
    window.location.replace('/pages/login.html')
}

function cerrarSesion() {
    sessionStorage.removeItem('sesionActiva')

    window.location.replace('/pages/login.html')
}
