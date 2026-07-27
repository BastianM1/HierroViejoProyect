export default defineNuxtRouteMiddleware((to) => {
    const { loggedIn, user } = useUserSession()

    // 1. Permitir siempre ir a la pantalla de login
    if (to.path === '/login') return

    // 2. Si no está logueado, redirigir obligatoriamente al login
    if (!loggedIn.value) {
        return navigateTo('/login')
    }

    const rol = user.value?.rol

    // 3. Si el rol es 'Cocina', bloquear todo excepto su monitor de cocina fullscreen
    if (rol === 'Cocina' && to.path !== '/cocina') {
        return navigateTo('/cocina')
    }

    // 4. Si el rol es 'Garzon', solo permitir pedidos y el visor de boletas/ventas individuales
    if (rol === 'Garzon') {
        const rutasPermitidas = ['/pedidos']
        const esVentaPermitida = to.path.startsWith('/ventas/') // Para que el garzón vea el detalle del pago finalizado

        if (!rutasPermitidas.includes(to.path) && !esVentaPermitida) {
            return navigateTo('/pedidos')
        }
    }
})