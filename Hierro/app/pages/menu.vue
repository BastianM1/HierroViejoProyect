<script setup lang="ts">
import type { MenuDiario } from '~/types/menu'
import type { Producto } from '~/types/producto'

definePageMeta({ layout: 'default' })

const { data: menu, refresh } = await useFetch<MenuDiario>('/api/menu')
const { data: productos } = await useFetch<Producto[]>('/api/productos')

const mostrarFormulario = ref(false)
const guardando = ref(false)
const productosSeleccionados = ref<number[]>([])

// 1. Agrupación dinámica de productos de la carta (para el modal)
const productosPorCategoria = computed(() => {
    if (!productos.value) return []
    const mapa = new Map<number, { id: number; nombre: string; items: Producto[] }>()
    
    productos.value.forEach(p => {
        const cat = p.categoria
        if (!cat) return
        if (!mapa.has(cat.id)) {
            mapa.set(cat.id, {
                id: cat.id,
                nombre: cat.nombre,
                items: []
            })
        }
        mapa.get(cat.id)!.items.push(p)
    })
    
    return Array.from(mapa.values())
})

// 2. Agrupación dinámica del menú diario activo (para la vista externa)
const detallesPorCategoria = computed(() => {
    if (!menu.value || !menu.value.detalles) return []
    const mapa = new Map<number, { id: number; nombre: string; items: any[] }>()
    
    menu.value.detalles.forEach(detalle => {
        const cat = detalle.producto.categoria
        if (!cat) return
        if (!mapa.has(cat.id)) {
            mapa.set(cat.id, {
                id: cat.id,
                nombre: cat.nombre,
                items: []
            })
        }
        mapa.get(cat.id)!.items.push(detalle)
    })
    
    return Array.from(mapa.values())
})

// Alternar la selección de un producto en el menú diario
function toggleSeleccion(productoId: number) {
    if (productosSeleccionados.value.includes(productoId)) {
        productosSeleccionados.value = productosSeleccionados.value.filter(id => id !== productoId)
    } else {
        productosSeleccionados.value.push(productoId)
    }
}

async function guardarMenu() {
    guardando.value = true
    try {
        await $fetch('/api/menu', {
            method: 'POST',
            body: { productoIds: productosSeleccionados.value }
        })
        mostrarFormulario.value = false
        productosSeleccionados.value = []
        await refresh()
    } catch (err: any) {
    } finally {
        guardando.value = false
    }
}

async function toggleDisponible(detalleId: number) {
    await $fetch(`/api/menu/${detalleId}/toggle`, { method: 'POST' })
    await refresh()
}
</script>

<template>
    <div class="space-y-8">
        <!-- Encabezado de la página -->
        <section class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
                <h1 class="text-3xl font-extrabold text-amber-500">Menú Diario</h1>
                <p class="mt-1 text-gray-400">Configura los platos disponibles para hoy.</p>
            </div>
            <UButton class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold" @click="mostrarFormulario = true">
                Configurar Menú
            </UButton>
        </section>

        <!-- Visualización del menú activo agrupado por categoría afuera del modal -->
        <section>
            <div v-if="!menu || detallesPorCategoria.length === 0" class="text-gray-400 text-sm">
                No hay menú configurado para hoy. Haz clic en "Configurar Menú" para comenzar.
            </div>
            
            <div v-else class="space-y-10">
                <div v-for="cat in detallesPorCategoria" :key="cat.id" class="space-y-4">
                    <!-- Título de la Categoría -->
                    <div class="border-b border-gray-800 pb-2">
                        <h2 class="text-xl font-bold text-amber-500 flex items-center gap-2">
                            📁 {{ cat.nombre }}
                        </h2>
                    </div>

                    <!-- Grid de platos activos en el salón -->
                    <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        <div v-for="detalle in cat.items" :key="detalle.id"
                            class="bg-gray-900 border rounded-2xl p-5 flex flex-col justify-between space-y-4"
                            :class="detalle.disponible ? 'border-gray-800' : 'border-red-500/50 opacity-60'">
                            
                            <div class="flex items-start justify-between gap-4">
                                <div>
                                    <p class="font-bold text-white text-lg leading-tight">{{ detalle.producto.nombre }}</p>
                                    <p class="text-xs mt-1.5 px-2 py-0.5 rounded-full inline-block bg-amber-500/20 text-amber-500 font-medium">
                                        {{ cat.nombre }}
                                    </p>
                                </div>
                                <UButton
                                    :class="detalle.disponible ? 'bg-green-600 hover:bg-green-500' : 'bg-red-600 hover:bg-red-500'"
                                    class="text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-colors shrink-0"
                                    size="sm"
                                    @click="toggleDisponible(detalle.id)">
                                    {{ detalle.disponible ? 'Disponible' : 'Agotado' }}
                                </UButton>
                            </div>
                            
                            <p class="text-amber-500 font-black text-xl">${{ detalle.producto.precio.toLocaleString('es-CL') }}</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    </div>

    <!-- Modal configurar menú (Diseño Amplio de 3 a 4 Columnas) -->
    <UModal v-model:open="mostrarFormulario" :ui="{ width: 'sm:max-w-4xl' }">
        <template #content>
            <div class="p-6 bg-gray-900 text-white flex flex-col max-h-[90vh]">
                <!-- Cabecera del Modal -->
                <div class="border-b border-gray-800 pb-4 mb-4">
                    <h2 class="text-2xl font-black text-amber-500">Configurar Menú del Día</h2>
                    <p class="text-sm text-gray-400 mt-1">Selecciona los platos que se ofrecerán hoy en el salón.</p>
                </div>

                <!-- Cuerpo del Modal (Categorizado y en formato Grid) -->
                <div class="flex-1 overflow-y-auto space-y-6 pr-1 max-h-[60vh]">
                    <div v-for="cat in productosPorCategoria" :key="cat.id" class="space-y-3">
                        <!-- Título de Categoría -->
                        <div class="sticky top-0 bg-gray-900 py-1 border-b border-gray-800/40 z-10">
                            <h3 class="text-sm font-black text-gray-400 tracking-wider uppercase flex items-center gap-1.5">
                                📋 {{ cat.nombre }}
                            </h3>
                        </div>

                        <!-- Grid de Selección -->
                        <div class="grid gap-3 sm:grid-cols-2">
                            <div v-for="producto in cat.items" :key="producto.id"
                                class="flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all duration-150 select-none"
                                :class="productosSeleccionados.includes(producto.id)
                                    ? 'bg-amber-500/10 border-amber-500/80 text-white shadow-lg shadow-amber-500/5'
                                    : 'bg-gray-800/40 border-gray-800 hover:border-gray-700 text-gray-300'"
                                @click="toggleSeleccion(producto.id)"
                            >
                                <div class="flex items-center gap-3">
                                    <!-- Checkbox estético -->
                                    <div class="w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-colors"
                                        :class="productosSeleccionados.includes(producto.id) ? 'bg-amber-500 border-amber-500' : 'border-gray-600'">
                                        <span v-if="productosSeleccionados.includes(producto.id)" class="text-gray-950 text-xs font-black">✓</span>
                                    </div>
                                    <div>
                                        <p class="font-bold text-sm leading-tight">{{ producto.nombre }}</p>
                                        <p class="text-xs text-gray-400 mt-0.5">${{ producto.precio.toLocaleString('es-CL') }}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Footer del Modal -->
                <div class="border-t border-gray-800 pt-4 mt-4 flex items-center justify-between">
                    <span class="text-xs text-gray-400 font-medium">
                        {{ productosSeleccionados.length }} platos seleccionados
                    </span>
                    <div class="flex gap-3">
                        <UButton color="neutral" variant="subtle" @click="mostrarFormulario = false" class="font-bold">
                            Cancelar
                        </UButton>
                        <UButton :loading="guardando" class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-black px-5 rounded-xl shadow-lg" @click="guardarMenu">
                            Guardar Menú
                        </UButton>
                    </div>
                </div>
            </div>
        </template>
    </UModal>
</template>