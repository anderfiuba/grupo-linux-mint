
const sesionActiva = sessionStorage.getItem('sesionActiva')

if (sesionActiva !== 'true') {
    window.location.replace('/pages/login.html')
}
