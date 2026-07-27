<script setup lang="ts">
definePageMeta({ layout: 'default' })

const route = useRoute()
const id = Number(route.params.id)

const { data: venta } = await useFetch(`/api/ventas/${id}`)

function imprimir() {
    window.print()
}
</script>

<template>
    <div class="space-y-6 max-w-lg mx-auto">
        <div class="flex items-center justify-between no-print">
            <NuxtLink to="/pedidos" class="text-gray-400 hover:text-white transition-colors">
                ← Volver a pedidos
            </NuxtLink>
            <UButton class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold" @click="imprimir">
                🖨️ Imprimir boleta
            </UButton>
        </div>

        <div id="comprobante" class="bg-gray-900 border border-gray-800 rounded-2xl p-8 space-y-6">
            <!-- Encabezado -->
            <div class="text-center space-y-1">
                <p class="text-2xl font-bold text-white">Hierro <span class="text-amber-500">Viejo</span></p>
                <p class="text-gray-400 text-sm">2 Norte 265, Viña del Mar</p>
                <p class="text-gray-400 text-sm">Comprobante de Venta</p>
            </div>

            <hr class="border-gray-700" />

            <!-- Datos -->
            <div class="space-y-2 text-sm">
                <div class="flex justify-between">
                    <span class="text-gray-400">N° Boleta</span>
                    <span class="text-white font-medium">#{{ venta?.id }}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-gray-400">Mesa</span>
                    <span class="text-white font-medium">{{ venta?.pedido.mesa.numero }}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-gray-400">Garzón</span>
                    <span class="text-white font-medium">{{ venta?.pedido.usuario.nombre }}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-gray-400">Fecha</span>
                    <span class="text-white font-medium">{{ new Date(venta?.fecha).toLocaleString('es-CL') }}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-gray-400">Método de pago</span>
                    <span class="text-white font-medium capitalize">{{ venta?.metodoPago }}</span>
                </div>
            </div>

            <hr class="border-gray-700" />

            <!-- Productos -->
            <div class="space-y-2">
                <p class="text-gray-400 text-xs uppercase tracking-widest">Detalle</p>
                <div v-for="detalle in venta?.pedido.detalles" :key="detalle.id" class="space-y-1">
                    <div class="flex justify-between text-sm">
                        <span class="text-gray-300">{{ detalle.cantidad }}x {{ detalle.producto.nombre }}</span>
                        <span class="text-white">${{ (detalle.producto.precio * detalle.cantidad).toLocaleString('es-CL') }}</span>
                    </div>
                    <p v-if="detalle.observacion" class="text-xs text-yellow-400">
                        ⚠️ {{ detalle.observacion }}
                    </p>
                </div>
            </div>

            <hr class="border-gray-700" />

            <!-- Total -->
            <div class="flex justify-between items-center">
                <span class="text-white font-bold text-lg">TOTAL</span>
                <span class="text-amber-500 font-bold text-2xl">${{ venta?.total.toLocaleString('es-CL') }}</span>
            </div>

            <div class="text-center text-gray-400 text-sm pt-2">
                ¡Gracias por su visita!
            </div>
        </div>
    </div>
</template>

<style>
@media print {
    .no-print { display: none !important; }
    header { display: none !important; }
    nav { display: none !important; }
    body { background: white !important; }
    #comprobante { 
        border: none !important; 
        background: white !important; 
        color: black !important;
        box-shadow: none !important;
    }
    #comprobante p, #comprobante span { color: black !important; }
}
</style>