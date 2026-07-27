<script setup lang="ts">
const { user } = useUserSession()
const route = useRoute()

const isActive = (path: string) => route.path === path || route.path.startsWith(path + '/')

async function logout() {
    await $fetch('/api/auth/logout', { method: 'POST' })
    await navigateTo('/login')
}
</script>

<template>
    <div class="min-h-screen bg-gray-950 text-white flex">

        <!-- Sidebar izquierdo -->
        <aside class="w-64 min-h-screen bg-gray-900 border-r border-gray-800 flex flex-col fixed left-0 top-0 bottom-0">
            <!-- Logo -->
            <div class="px-6 py-6 border-b border-gray-800">
                <p class="text-xs font-semibold uppercase tracking-widest text-amber-500">Panel de Gestión</p>
                <p class="text-xl font-bold text-white mt-1">Hierro <span class="text-amber-500">Viejo</span></p>
            </div>

            <!-- Navegación -->
            <nav class="flex-1 px-4 py-6 space-y-6 overflow-y-auto">

                <!-- Sección General (Solo Administrador) -->
                <div v-if="user?.rol === 'Administrador'">
                    <p class="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2 px-2">General</p>
                    <div class="space-y-1">
                        <NuxtLink to="/"
                            class="flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors"
                            :class="isActive('/') && route.path === '/' ? 'bg-amber-500/20 text-amber-500 font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800'">
                            🏠 Inicio
                        </NuxtLink>
                        <NuxtLink to="/usuarios"
                            class="flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors"
                            :class="isActive('/usuarios') ? 'bg-amber-500/20 text-amber-500 font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800'">
                            👥 Usuarios
                        </NuxtLink>
                    </div>
                </div>

                <!-- Sección Bodega / Administrativa (Solo Administrador) -->
                <div v-if="user?.rol === 'Administrador'">
                    <p class="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2 px-2">Administración</p>
                    <div class="space-y-1">
                        <NuxtLink to="/categorias"
                            class="flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors"
                            :class="isActive('/categorias') ? 'bg-amber-500/20 text-amber-500 font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800'">
                            🏷️ Categorías
                        </NuxtLink>
                        <NuxtLink to="/materias-primas"
                            class="flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors"
                            :class="isActive('/materias-primas') ? 'bg-amber-500/20 text-amber-500 font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800'">
                            📦 Materias Primas
                        </NuxtLink>
                        <NuxtLink to="/productos"
                            class="flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors"
                            :class="isActive('/productos') ? 'bg-amber-500/20 text-amber-500 font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800'">
                            📋 Productos
                        </NuxtLink>
                        <NuxtLink to="/menu"
                            class="flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors"
                            :class="isActive('/menu') ? 'bg-amber-500/20 text-amber-500 font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800'">
                            📅 Menú Diario
                        </NuxtLink>
                    </div>
                </div>

                <!-- Sección Operativa -->
                <div>
                    <p class="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2 px-2">Operaciones</p>
                    <div class="space-y-1">
                        <!-- Visible para Garzones y Administradores -->
                        <NuxtLink v-if="user?.rol === 'Administrador' || user?.rol === 'Garzon'" to="/pedidos"
                            class="flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors"
                            :class="isActive('/pedidos') ? 'bg-amber-500/20 text-amber-500 font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800'">
                            🍽️ Pedidos
                        </NuxtLink>
                        
                        <!-- Solo Administradores -->
                        <NuxtLink v-if="user?.rol === 'Administrador'" to="/reportes"
                            class="flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors"
                            :class="isActive('/reportes') && route.path === '/reportes' ? 'bg-amber-500/20 text-amber-500 font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800'">
                            📊 Reportes
                        </NuxtLink>
                        
                        <NuxtLink v-if="user?.rol === 'Administrador'" to="/reportes/historico"
                            class="flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors"
                            :class="isActive('/reportes/historico') ? 'bg-amber-500/20 text-amber-500 font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800'">
                            📈 Reporte Histórico
                        </NuxtLink>

                        <!-- MODIFICADO: Se removió "Monitor Cocina" y se agregó "Comandas Barra" de forma fija -->
                        <NuxtLink v-if="user?.rol === 'Administrador' || user?.rol === 'Garzon'" to="/barra"
                            class="flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors"
                            :class="isActive('/barra') ? 'bg-amber-500/20 text-amber-500 font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800'">
                            🍺 Comandas Barra
                        </NuxtLink>
                    </div>
                </div>
            </nav>

            <!-- Usuario y logout -->
            <div class="px-4 py-4 border-t border-gray-800">
                <div class="flex items-center justify-between gap-3 bg-gray-800 rounded-xl px-3 py-3">
                    <div class="min-w-0 flex-1">
                        <p class="text-sm font-medium text-white truncate">{{ user?.nombre }}</p>
                        <p class="text-xs text-amber-500 truncate">{{ user?.rol }}</p>
                    </div>
                    <UButton color="neutral" variant="subtle" size="sm" class="shrink-0" @click="logout">
                        Salir
                    </UButton>
                </div>
            </div>
        </aside>

        <!-- Contenido principal -->
        <main class="ml-64 flex-1 px-8 py-8 min-h-screen">
            <slot />
        </main>
    </div>
</template>