<script setup lang="ts">
definePageMeta({ layout: 'default' })

const reporteKey = ref(0)
const ventasKey = ref(0)

const { data: reporte, refresh } = await useFetch('/api/reportes', {
    key: `reporte-${reporteKey.value}`
})

const { data: ventas, refresh: refreshVentas } = await useFetch('/api/ventas', {
    key: `ventas-${ventasKey.value}`
})

const stockCritico = computed(() =>
    reporte.value?.stockCritico.filter((m: any) => m.cantidadDisponible <= m.stockMinimo) ?? []
)

const cerrandoJornada = ref(false)
const jornadaCerrada = ref(false)

async function cerrarJornada() {
    cerrandoJornada.value = true
    try {
        await $fetch('/api/jornada/cerrar', { method: 'POST' })
        jornadaCerrada.value = true
        reporteKey.value++
        ventasKey.value++
        await refresh()
        await refreshVentas()
    } catch (err: any) {
    } finally {
        cerrandoJornada.value = false
    }
}
</script>

<template>
    <div class="space-y-8">
        <section>
            <h1 class="text-3xl font-extrabold text-amber-500">Reportes</h1>
            <p class="mt-1 text-gray-400">Resumen de ventas e inventario del día.</p>
        </section>

        <UAlert
            v-if="reporte?.jornadaCerrada"
            color="warning"
            variant="soft"
            title="La jornada fue cerrada. Configure el menú del día para comenzar una nueva jornada."
        />

        <!-- Resumen del día -->
        <section class="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                <p class="text-gray-400 text-sm">Total del día</p>
                <p class="text-2xl font-bold text-amber-500 mt-1">
                    ${{ reporte?.totalDia.toLocaleString('es-CL') }}
                </p>
            </div>
            <div class="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                <p class="text-gray-400 text-sm">Ventas realizadas</p>
                <p class="text-2xl font-bold text-white mt-1">{{ reporte?.cantidadVentas }}</p>
            </div>
            <div class="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                <p class="text-gray-400 text-sm">Efectivo</p>
                <p class="text-2xl font-bold text-green-400 mt-1">
                    ${{ reporte?.efectivo.toLocaleString('es-CL') }}
                </p>
            </div>
            <div class="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                <p class="text-gray-400 text-sm">Tarjeta</p>
                <p class="text-2xl font-bold text-blue-400 mt-1">
                    ${{ reporte?.tarjeta.toLocaleString('es-CL') }}
                </p>
            </div>
        </section>

        <!-- Ventas del día -->
        <section class="space-y-4">
            <h2 class="text-xl font-bold text-white">Ventas del día</h2>
            <div v-if="!ventas?.length" class="text-gray-400 text-sm">
                No hay ventas registradas hoy.
            </div>
            <div class="space-y-2">
                <div v-for="venta in ventas" :key="venta.id"
                    class="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex items-center justify-between">
                    <div>
                        <p class="text-white font-medium">Mesa {{ venta.pedido.mesa.numero }}</p>
                        <p class="text-gray-400 text-sm">
                            {{ new Date(venta.fecha).toLocaleString('es-CL') }} — {{ venta.metodoPago }}
                        </p>
                    </div>
                    <div class="flex items-center gap-3">
                        <p class="text-amber-500 font-bold">${{ venta.total.toLocaleString('es-CL') }}</p>
                        <NuxtLink :to="`/ventas/${venta.id}`">
                            <UButton color="neutral" variant="subtle" size="sm">Ver boleta</UButton>
                        </NuxtLink>
                    </div>
                </div>
            </div>
        </section>

        <!-- Productos más vendidos -->
        <section class="space-y-4">
            <h2 class="text-xl font-bold text-white">Productos más vendidos hoy</h2>
            <div v-if="reporte?.masVendidos.length === 0" class="text-gray-400 text-sm">
                No hay ventas registradas hoy.
            </div>
            <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                <div v-for="producto in reporte?.masVendidos" :key="producto.nombre"
                    class="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex items-center justify-between">
                    <div>
                        <p class="font-medium text-white">{{ producto.nombre }}</p>
                        <p class="text-sm text-gray-400">{{ producto.cantidad }} unidades vendidas</p>
                    </div>
                    <p class="font-bold text-amber-500">${{ producto.total.toLocaleString('es-CL') }}</p>
                </div>
            </div>
        </section>

        <!-- Stock crítico -->
        <section class="space-y-4">
            <h2 class="text-xl font-bold text-white">Stock crítico</h2>
            <div v-if="stockCritico.length === 0" class="text-gray-400 text-sm">
                No hay ingredientes con stock crítico.
            </div>
            <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                <div v-for="materia in stockCritico" :key="materia.id"
                    class="bg-gray-900 border border-red-500/50 rounded-2xl p-4">
                    <p class="font-medium text-white">{{ materia.nombre }}</p>
                    <div class="flex justify-between mt-2 text-sm">
                        <span class="text-red-400">Disponible: {{ materia.cantidadDisponible }} {{ materia.unidadMedida }}</span>
                        <span class="text-gray-400">Mínimo: {{ materia.stockMinimo }} {{ materia.unidadMedida }}</span>
                    </div>
                </div>
            </div>
        </section>

        <div class="flex justify-between items-center">
            <UButton color="neutral" variant="subtle" @click="refresh">
                Actualizar reporte
            </UButton>
            <UButton
                :loading="cerrandoJornada"
                class="bg-red-600 text-white hover:bg-red-500 font-bold"
                @click="cerrarJornada">
                🔒 Cerrar Jornada
            </UButton>
        </div>

        <UAlert
            v-if="jornadaCerrada"
            color="success"
            variant="soft"
            title="Jornada cerrada correctamente. El sistema está listo para el próximo día."
        />
    </div>
</template>