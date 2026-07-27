<script setup lang="ts">
const { user } = useUserSession()
</script>

<template>
    <div class="space-y-6">
        <div>
            <h1 class="text-3xl font-bold text-white">
                Bienvenido, <span class="text-amber-500">{{ user?.nombre }}</span>
            </h1>
            <p class="text-gray-400 mt-1">Panel de gestión del restaurante Hierro Viejo</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <NuxtLink to="/pedidos" class="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-amber-500 transition-colors">
                <p class="text-amber-500 text-2xl mb-2">🍽️</p>
                <p class="font-semibold text-white">Pedidos</p>
                <p class="text-sm text-gray-400">Gestionar pedidos y comandas</p>
            </NuxtLink>

            <NuxtLink v-if="user?.rol === 'Administrador'" to="/productos" class="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-amber-500 transition-colors">
                <p class="text-amber-500 text-2xl mb-2">📋</p>
                <p class="font-semibold text-white">Productos</p>
                <p class="text-sm text-gray-400">Administrar el menú</p>
            </NuxtLink>

            <NuxtLink v-if="user?.rol === 'Administrador'" to="/materias-primas" class="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-amber-500 transition-colors">
                <p class="text-amber-500 text-2xl mb-2">📦</p>
                <p class="font-semibold text-white">Materias Primas</p>
                <p class="text-sm text-gray-400">Control de inventario</p>
            </NuxtLink>

            <NuxtLink v-if="user?.rol === 'Administrador'" to="/categorias" class="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-amber-500 transition-colors">
                <p class="text-amber-500 text-2xl mb-2">🏷️</p>
                <p class="font-semibold text-white">Categorías</p>
                <p class="text-sm text-gray-400">Organizar el menú</p>
            </NuxtLink>

            <NuxtLink v-if="user?.rol === 'Administrador'" to="/usuarios" class="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-amber-500 transition-colors">
                <p class="text-amber-500 text-2xl mb-2">👥</p>
                <p class="font-semibold text-white">Usuarios</p>
                <p class="text-sm text-gray-400">Gestionar el personal</p>
            </NuxtLink>

            <NuxtLink v-if="user?.rol === 'Administrador'" to="/reportes" class="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-amber-500 transition-colors">
                <p class="text-amber-500 text-2xl mb-2">📊</p>
                <p class="font-semibold text-white">Reportes</p>
                <p class="text-sm text-gray-400">Ver estadísticas de ventas</p>
            </NuxtLink>
        </div>
    </div>
</template>