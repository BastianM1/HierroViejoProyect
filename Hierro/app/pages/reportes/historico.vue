<script setup lang="ts">
definePageMeta({ layout: 'default' })

const { data: historico } = await useFetch('/api/reportes/historico')

const diaExpandido = ref<string | null>(null)

function toggleDia(fecha: string) {
    diaExpandido.value = diaExpandido.value === fecha ? null : fecha
}

const totalGeneral = computed(() =>
    historico.value?.reduce((acc, dia) => acc + dia.totalVentas, 0) ?? 0
)

const totalVentasGeneral = computed(() =>
    historico.value?.reduce((acc, dia) => acc + dia.cantidadVentas, 0) ?? 0
)
</script>

<template>
    <div class="space-y-8">
        <section>
            <h1 class="text-3xl font-extrabold text-amber-500">Reporte Histórico</h1>
            <p class="mt-1 text-gray-400">Resumen de ventas por jornada.</p>
        </section>

        <!-- Resumen general -->
        <section class="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <div class="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                <p class="text-gray-400 text-sm">Total acumulado</p>
                <p class="text-2xl font-bold text-amber-500 mt-1">
                    ${{ totalGeneral.toLocaleString('es-CL') }}
                </p>
            </div>
            <div class="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                <p class="text-gray-400 text-sm">Total ventas realizadas</p>
                <p class="text-2xl font-bold text-white mt-1">{{ totalVentasGeneral }}</p>
            </div>
            <div class="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                <p class="text-gray-400 text-sm">Jornadas registradas</p>
                <p class="text-2xl font-bold text-white mt-1">{{ historico?.length }}</p>
            </div>
        </section>

        <!-- Historial por día -->
        <section class="space-y-4">
            <h2 class="text-xl font-bold text-white">Detalle por jornada</h2>

            <div v-if="!historico?.length" class="text-gray-400 text-sm">
                No hay jornadas registradas.
            </div>

            <div class="space-y-3">
                <div v-for="dia in historico" :key="dia.fecha"
                    class="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">

                    <!-- Header del día -->
                    <div class="p-5 flex items-center justify-between cursor-pointer hover:bg-gray-800 transition-colors"
                        @click="toggleDia(dia.fecha)">
                        <div class="flex items-center gap-4">
                            <div>
                                <p class="font-bold text-white">{{ dia.fecha }}</p>
                                <p class="text-sm text-gray-400">{{ dia.cantidadVentas }} ventas realizadas</p>
                            </div>
                        </div>
                        <div class="flex items-center gap-6">
                            <div class="text-right hidden sm:block">
                                <p class="text-xs text-gray-400">Efectivo</p>
                                <p class="text-green-400 font-medium">${{ dia.efectivo.toLocaleString('es-CL') }}</p>
                            </div>
                            <div class="text-right hidden sm:block">
                                <p class="text-xs text-gray-400">Tarjeta</p>
                                <p class="text-blue-400 font-medium">${{ dia.tarjeta.toLocaleString('es-CL') }}</p>
                            </div>
                            <div class="text-right">
                                <p class="text-xs text-gray-400">Total</p>
                                <p class="text-amber-500 font-bold text-lg">${{ dia.totalVentas.toLocaleString('es-CL') }}</p>
                            </div>
                            <span class="text-gray-400 text-lg">{{ diaExpandido === dia.fecha ? '▲' : '▼' }}</span>
                        </div>
                    </div>

                    <!-- Detalle expandible -->
                    <div v-if="diaExpandido === dia.fecha" class="border-t border-gray-800 p-5 space-y-4">

                        <!-- Métodos de pago -->
                        <div class="grid grid-cols-2 gap-3">
                            <div class="bg-gray-800 rounded-xl p-3">
                                <p class="text-xs text-gray-400">💵 Efectivo</p>
                                <p class="text-green-400 font-bold mt-1">${{ dia.efectivo.toLocaleString('es-CL') }}</p>
                            </div>
                            <div class="bg-gray-800 rounded-xl p-3">
                                <p class="text-xs text-gray-400">💳 Tarjeta</p>
                                <p class="text-blue-400 font-bold mt-1">${{ dia.tarjeta.toLocaleString('es-CL') }}</p>
                            </div>
                        </div>

                        <!-- Productos vendidos -->
                        <div>
                            <p class="text-sm font-medium text-gray-300 mb-2">Productos vendidos</p>
                            <div class="space-y-2">
                                <div v-for="(producto, nombre) in dia.productosVendidos" :key="nombre"
                                    class="flex items-center justify-between bg-gray-800 rounded-xl p-3">
                                    <div>
                                        <p class="text-white text-sm font-medium">{{ producto.nombre }}</p>
                                        <p class="text-gray-400 text-xs">{{ producto.cantidad }} unidades</p>
                                    </div>
                                    <p class="text-amber-500 font-bold">${{ producto.total.toLocaleString('es-CL') }}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    </div>
</template>