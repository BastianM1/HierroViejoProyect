export default defineNuxtRouteMiddleware(() => {
  const { user } = useUserSession()

  if (user.value?.rol !== 'Administrador') {
    return navigateTo('/')
  }
})