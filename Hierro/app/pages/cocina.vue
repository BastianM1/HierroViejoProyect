<script setup lang="ts">
import type { Pedido } from '~/types/pedido'
import type { Categoria } from '~/types/categoria'

definePageMeta({ layout: false })

const { user, clear } = useUserSession()

const { data: pedidos, refresh } = await useFetch<Pedido[]>('/api/pedidos', { server: false })
const { data: categorias, refresh: refreshCategorias } = await useFetch<Categoria[]>('/api/categorias')

const seleccionadosLocales = ref<number[]>([])

onMounted(() => {
    if (!user.value) {
        navigateTo('/login')
    } else if (user.value.rol !== 'Cocina' && user.value.rol !== 'Administrador') {
        navigateTo('/pedidos')
    }
})

// Cargar categorías activas para Cocina (si es 'cocina' o 'ambas')
watch(categorias, (nuevasCategorias) => {
    if (nuevasCategorias) {
        seleccionadosLocales.value = nuevasCategorias
            .filter(c => (c as any).destino === 'cocina' || (c as any).destino === 'ambas')
            .map(c => c.id)
    }
}, { immediate: true })

// Lógica de conmutación inteligente para Cocina
async function toggleCategoria(cat: Categoria) {
    const id = cat.id
    const destinoActual = (cat as any).destino || 'cocina'
    
    const enCocina = destinoActual === 'cocina' || destinoActual === 'ambas'
    const enBarra = destinoActual === 'barra' || destinoActual === 'ambas'
    
    const nuevoEnCocina = !enCocina
    
    // Determinamos el nuevo estado combinado
    let nuevoDestino = 'ninguno'
    if (nuevoEnCocina && enBarra) nuevoDestino = 'ambas'
    else if (nuevoEnCocina && !enBarra) nuevoDestino = 'cocina'
    else if (!nuevoEnCocina && enBarra) nuevoDestino = 'barra'
    else nuevoDestino = 'ninguno'

    // Cambio visual instantáneo (UI Optimista)
    if (nuevoEnCocina) {
        if (!seleccionadosLocales.value.includes(id)) seleccionadosLocales.value.push(id)
    } else {
        seleccionadosLocales.value = seleccionadosLocales.value.filter(x => x !== id)
    }

    try {
        await $fetch(`/api/categorias/${id}`, {
            method: 'PUT',
            body: {
                nombre: cat.nombre,
                descripcion: cat.descripcion,
                destino: nuevoDestino
            }
        })
        await refreshCategorias()
        await refresh()
    } catch (err) {
        console.error('Error al actualizar:', err)
        await refreshCategorias()
    }
}

let intervalId: any = null
onMounted(() => {
    intervalId = setInterval(() => {
        refresh()
        refreshCategorias()
    }, 10000)
})

onUnmounted(() => {
    if (intervalId) clearInterval(intervalId)
})

const comandasActivas = computed(() => {
    if (!pedidos.value) return []
    
    return pedidos.value
        .filter(p => p.estado === 'pendiente' || p.estado === 'en_cocina')
        .map(p => {
            const detallesCocina = p.detalles?.filter(d => {
                const catId = d.producto?.categoria?.id
                return catId && seleccionadosLocales.value.includes(catId)
            }) ?? []
            
            return {
                ...p,
                detallesFiltrados: detallesCocina
            }
        })
        .filter(p => p.detallesFiltrados.length > 0)
        .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime())
})

const actualizandoId = ref<number | null>(null)
async function actualizarEstado(pedidoId: number, nuevoEstado: string) {
    actualizandoId.value = pedidoId
    try {
        await $fetch(`/api/pedidos/${pedidoId}/estado`, {
            method: 'POST',
            body: { estado: nuevoEstado }
        })
        await refresh()
    } catch (err) {
        console.error('Error al actualizar estado:', err)
    } finally {
        actualizandoId.value = null
    }
}

async function cerrarSesion() {
    await clear()
    await navigateTo('/login')
}

function minutosTranscurridos(fecha: Date) {
    const ahora = new Date()
    const inicio = new Date(fecha)
    return Math.floor((ahora.getTime() - inicio.getTime()) / 60000)
}

function formatHora(fecha: Date) {
    return new Date(fecha).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
}
</script>

<template>
    <div class="min-h-screen bg-gray-950 text-white p-6 space-y-6 flex flex-col justify-between">
        <div class="space-y-6">
            <header class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-gray-800 pb-4">
                <div>
                    <h1 class="text-3xl font-extrabold text-amber-500 flex items-center gap-2">
                        🍳 Monitor de Cocina
                    </h1>
                    <p class="mt-1 text-gray-400 text-sm">Gestiona las categorías visibles en la Cocina en tiempo real.</p>
                </div>
                
                <div class="flex flex-wrap items-center gap-4">
                    <div class="flex items-center gap-2 bg-gray-900 border border-gray-800 px-3 py-1.5 rounded-xl text-xs">
                        <span class="flex h-2 w-2 relative">
                            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span class="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        <span class="text-gray-400 font-medium">Auto-refresco activo (10s)</span>
                    </div>

                    <UButton color="red" variant="soft" size="sm" class="font-bold" @click="cerrarSesion">
                        Cerrar Sesión
                    </UButton>
                </div>
            </header>

            <section class="bg-gray-900 border border-gray-800 p-4 rounded-2xl space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <div class="space-y-0.5">
                        <p class="text-sm font-bold text-gray-200">Mostrar en Cocina:</p>
                        <p class="text-xs text-gray-500">Marca las categorías que quieras ver en este monitor. Pueden compartirse con Barra.</p>
                    </div>
                    <span class="text-xs font-bold text-amber-500 bg-amber-500/10 px-2.5 py-1 rounded-lg">
                        {{ seleccionadosLocales.length }} categorías activas
                    </span>
                </div>

                <div class="flex flex-wrap gap-2.5 pt-1">
                    <button
                        v-for="cat in categorias"
                        :key="cat.id"
                        type="button"
                        class="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 select-none active:scale-95 border"
                        :class="seleccionadosLocales.includes(cat.id)
                            ? 'bg-amber-500/15 text-amber-500 border-amber-500/60 shadow-lg shadow-amber-500/5'
                            : 'bg-gray-800/40 text-gray-400 border-transparent hover:border-gray-800 hover:bg-gray-800'"
                        @click="toggleCategoria(cat)"
                    >
                        <div class="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors"
                            :class="seleccionadosLocales.includes(cat.id) ? 'bg-amber-500 border-amber-500' : 'border-gray-600'">
                            <span v-if="seleccionadosLocales.includes(cat.id)" class="text-white text-[10px] font-black">✓</span>
                        </div>
                        {{ cat.nombre }}
                        <span v-if="(cat as any).destino === 'ambas'" class="text-[10px] opacity-75 bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded">
                            Cocina + Barra
                        </span>
                    </button>
                </div>
            </section>

            <main>
                <div v-if="comandasActivas.length === 0" class="flex flex-col items-center justify-center py-20 text-center space-y-4">
                    <p class="text-gray-500 text-lg">No hay comandas asignadas a la cocina.</p>
                    <p class="text-gray-600 text-sm">Marca categorías arriba para comenzar a recibir sus comandas aquí.</p>
                </div>

                <div v-else class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    <div 
                        v-for="pedido in comandasActivas" 
                        :key="pedido.id"
                        class="bg-gray-900 border rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-xl"
                        :class="pedido.estado === 'pendiente' 
                            ? 'border-yellow-500/40 shadow-yellow-500/5' 
                            : 'border-blue-500/40 shadow-blue-500/5'"
                    >
                        <div>
                            <div class="flex items-start justify-between">
                                <div>
                                    <h2 class="text-2xl font-black text-white">MESA {{ pedido.mesa.numero }}</h2>
                                    <p class="text-xs text-gray-500 mt-0.5">Comanda #{{ pedido.numeroPedido }} · {{ formatHora(pedido.fecha) }}</p>
                                </div>
                                <span 
                                    class="text-xs font-bold px-2 py-1 rounded-lg"
                                    :class="minutosTranscurridos(pedido.fecha) >= 20 
                                        ? 'bg-red-500/20 text-red-400 animate-pulse' 
                                        : minutosTranscurridos(pedido.fecha) >= 10 
                                        ? 'bg-yellow-500/20 text-yellow-400' 
                                        : 'bg-gray-800 text-gray-400'"
                                >
                                    ⏱️ {{ minutosTranscurridos(pedido.fecha) }} min
                                </span>
                            </div>

                            <div class="border-t-2 border-dashed border-gray-800 my-4"></div>

                            <div class="space-y-4">
                                <div v-for="detalle in pedido.detallesFiltrados" :key="detalle.id" class="space-y-1">
                                    <div class="flex items-start gap-2">
                                        <span class="bg-gray-800 text-amber-500 text-sm font-black px-2 py-0.5 rounded-md min-w-[28px] text-center">
                                            {{ detalle.cantidad }}x
                                        </span>
                                        <span class="text-gray-100 font-bold text-base leading-snug">
                                            {{ detalle.producto.nombre }}
                                        </span>
                                    </div>
                                    <div v-if="detalle.observacion" class="ml-9 bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-2">
                                        <p class="text-xs text-yellow-400 font-semibold">
                                            ⚠️ {{ detalle.observacion }}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div>
                            <div class="border-t border-gray-800/60 pt-3 mt-4">
                                <p class="text-xs text-gray-500 mb-3">Garzón: {{ pedido.usuario.nombre }}</p>
                                
                                <UButton 
                                    v-if="pedido.estado === 'pendiente'"
                                    class="w-full bg-yellow-500 text-gray-950 hover:bg-yellow-400 font-black text-center justify-center py-2.5 rounded-xl shadow-lg"
                                    :loading="actualizandoId === pedido.id"
                                    @click="actualizarEstado(pedido.id, 'en_cocina')"
                                >
                                    Empezar Preparación
                                </UButton>

                                <UButton 
                                    v-if="pedido.estado === 'en_cocina'"
                                    class="w-full bg-green-600 text-white hover:bg-green-500 font-black text-center justify-center py-2.5 rounded-xl shadow-lg"
                                    :loading="actualizandoId === pedido.id"
                                    @click="actualizarEstado(pedido.id, 'entregado')"
                                >
                                    ✓ Terminado / Listo
                                </UButton>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>

        <footer class="text-center text-xs text-gray-600 pt-8 border-t border-gray-900">
            Hierro Viejo KDS v1.0 · Sistema de Cocina
        </footer>
    </div>
</template>