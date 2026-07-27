<script setup lang="ts">
import type { Pedido } from '~/types/pedido'
import type { Mesa } from '~/types/mesa'
import type { MenuDiario } from '~/types/menu'

definePageMeta({ layout: 'default' })

const { user } = useUserSession()
const { data: pedidos, refresh } = await useFetch<Pedido[]>('/api/pedidos')
const { data: mesas, refresh: refreshMesas } = await useFetch<Mesa[]>('/api/mesas')
const { data: menu } = await useFetch<MenuDiario>('/api/menu')

// Traemos el inventario de materias primas en tiempo real para validar stock físico
const { data: materiasPrimas } = await useFetch<any[]>('/api/materias-primas')

const mostrarFormulario = ref(false)
const guardando = ref(false)
const creandoMesa = ref(false)
const errorFormulario = ref('')

const formulario = reactive({
    mesaId: 0,
    productos: [] as { productoId: number, cantidad: number, observacion: string, nombre: string, precio: number }[]
})

// Filtrar mesas ocupadas: solo muestra mesas que no tengan pedidos activos
const mesasOpciones = computed(() => {
    const mesasOcupadasIds = pedidos.value
        ?.filter(p => p.estado !== 'cerrado')
        ?.map(p => p.mesaId) ?? []
    
    return mesas.value
        ?.filter(m => !mesasOcupadasIds.includes(m.id))
        .map(m => ({ label: `Mesa ${m.numero}`, value: m.id })) ?? []
})

const productosDisponibles = computed(() =>
    menu.value?.detalles.filter(d => d.disponible) ?? [])

// Agrupar dinámicamente los productos disponibles por su categoría para la interfaz del garzón
const productosDisponiblesPorCategoria = computed(() => {
    const disponibles = productosDisponibles.value
    const mapa = new Map<number, { id: number; nombre: string; items: typeof disponibles }>()
    
    disponibles.forEach(d => {
        const cat = d.producto.categoria
        if (!cat) return
        if (!mapa.has(cat.id)) {
            mapa.set(cat.id, {
                id: cat.id,
                nombre: cat.nombre,
                items: []
            })
        }
        mapa.get(cat.id)!.items.push(d)
    })
    
    return Array.from(mapa.values())
})

// 1. Calcular cuántas unidades de cada producto están "comprometidas" en mesas activas actualmente
const stockComprometido = computed(() => {
    const conteo: Record<number, number> = {}
    pedidos.value?.forEach(pedido => {
        if (pedido.estado !== 'cerrado') {
            pedido.detalles?.forEach(detalle => {
                const prodId = detalle.producto?.id
                if (prodId) {
                    conteo[prodId] = (conteo[prodId] || 0) + detalle.cantidad
                }
            })
        }
    })
    return conteo
})

// 2. Calcular los ingredientes comprometidos en tiempo real por coincidencia de nombre o recetas
const ingredientesComprometidos = computed(() => {
    const conteoPorNombre: Record<string, number> = {}
    const conteoPorId: Record<number, number> = {}
    
    pedidos.value?.forEach(pedido => {
        if (pedido.estado !== 'cerrado') {
            pedido.detalles?.forEach(detalle => {
                const producto = detalle.producto
                const cantidadPedida = detalle.cantidad
                
                // Si el producto tiene recetas explícitas asociadas
                if (producto?.recetas && Array.isArray(producto.recetas)) {
                    producto.recetas.forEach((r: any) => {
                        const mpId = r.materiaPrimaId
                        const cantidadUsada = r.cantidadUsada || 1
                        if (mpId) {
                            conteoPorId[mpId] = (conteoPorId[mpId] || 0) + (cantidadUsada * cantidadPedida)
                        }
                    })
                } else {
                    // Fallback directo por coincidencia de nombre (ej: Producto "Flan" -> Materia prima "flan")
                    const nombreNormalizado = producto?.nombre?.toLowerCase().trim()
                    if (nombreNormalizado) {
                        conteoPorNombre[nombreNormalizado] = (conteoPorNombre[nombreNormalizado] || 0) + cantidadPedida
                    }
                }
            })
        }
    })
    return { porId: conteoPorId, porNombre: conteoPorNombre }
})

// 3. Obtener el stock físico real restante (Materia prima disponible - Comprometido en mesas activas)
function obtenerStockRealDisponible(detalle: any) {
    if (!detalle || !detalle.producto) return 0
    
    const producto = detalle.producto
    const prodId = producto.id
    const nombreProductoNormalizado = producto.nombre?.toLowerCase().trim()
    
    // CASO A: Si el plato en el menú diario tiene un límite estático establecido
    const stockMenuInicial = 
        detalle.stock !== undefined ? detalle.stock :
        detalle.cantidad !== undefined ? detalle.cantidad :
        detalle.stockDisponible !== undefined ? detalle.stockDisponible :
        null

    if (stockMenuInicial !== null && stockMenuInicial > 0) {
        const yaPedido = stockComprometido.value[prodId] || 0
        return Math.max(0, stockMenuInicial - yaPedido)
    }

    // CASO B: Si tiene recetas enlazadas con materias primas
    if (producto.recetas && Array.isArray(producto.recetas) && producto.recetas.length > 0) {
        let maxPosible = Infinity
        for (const r of producto.recetas) {
            const mpId = r.materiaPrimaId
            const cantidadUsada = r.cantidadUsada || 1
            const mp = materiasPrimas.value?.find((m: any) => m.id === mpId)
            
            if (mp) {
                const disponibleDb = mp.cantidadDisponible || 0
                const comprometido = ingredientesComprometidos.value.porId[mpId] || 0
                const realDisponibleInsumo = Math.max(0, disponibleDb - comprometido)
                const platosPosibles = Math.floor(realDisponibleInsumo / cantidadUsada)
                
                if (platosPosibles < maxPosible) {
                    maxPosible = platosPosibles
                }
            }
        }
        return maxPosible === Infinity ? 0 : maxPosible
    }

    // CASO C: Coincidencia inteligente 1:1 por nombre (ej: Producto "Flan" -> Materia Prima "flan" de la DB)
    const mpCoincidente = materiasPrimas.value?.find(
        (m: any) => m.nombre?.toLowerCase().trim() === nombreProductoNormalizado
    )
    if (mpCoincidente) {
        const disponibleDb = mpCoincidente.cantidadDisponible || 0
        const comprometido = ingredientesComprometidos.value.porNombre[nombreProductoNormalizado] || 0
        return Math.max(0, disponibleDb - comprometido)
    }

    // Si no tiene límites, recetas o materias primas que coincidan, se asume libre
    return 99
}

// Determinar si el botón del plato se activa en el menú
function estaDisponible(detalle: any) {
    return obtenerStockRealDisponible(detalle) > 0
}

// Crear una mesa de forma automática y rápida desde el modal
async function crearNuevaMesa() {
    creandoMesa.value = true
    errorFormulario.value = ''
    try {
        const siguienteNumero = (mesas.value?.reduce((max, m) => m.numero > max ? m.numero : max, 0) ?? 0) + 1
        const nuevaMesa = await $fetch<{ id: number, numero: number }>('/api/mesas', {
            method: 'POST',
            body: { numero: siguienteNumero }
        })
        await refreshMesas()
        formulario.mesaId = nuevaMesa.id
    } catch (err: any) {
        errorFormulario.value = err?.data?.message || 'No se pudo crear la mesa de forma automática.'
    } finally {
        creandoMesa.value = false
    }
}

// Agregar producto validando stock disponible real
function agregarProducto(productoId: number, nombre: string, precio: number, stockReal: number) {
    const existe = formulario.productos.find(p => p.productoId === productoId)
    const cantidadEnFormulario = existe ? existe.cantidad : 0

    if (cantidadEnFormulario >= stockReal) {
        errorFormulario.value = `¡Stock agotado! El plato "${nombre}" ya está reservado por completo en las mesas activas.`
        return
    }

    errorFormulario.value = ''
    if (existe) {
        existe.cantidad++
    } else {
        formulario.productos.push({ productoId, cantidad: 1, observacion: '', nombre, precio })
    }
}

function quitarProducto(productoId: number) {
    formulario.productos = formulario.productos.filter(p => p.productoId !== productoId)
}

function aumentarCantidad(productoId: number) {
    const p = formulario.productos.find(p => p.productoId === productoId)
    if (p) {
        const detalleOriginal = menu.value?.detalles.find(d => d.producto.id === productoId)
        const stockReal = detalleOriginal ? obtenerStockRealDisponible(detalleOriginal) : 0

        if (p.cantidad >= stockReal) {
            errorFormulario.value = `No puedes agregar más "${p.nombre}". Stock máximo de inventario alcanzado (${stockReal} disp.)`
            return
        }
        errorFormulario.value = ''
        p.cantidad++
    }
}

// Disminuir cantidad de un producto
function disminuirCantidad(productoId: number) {
    const p = formulario.productos.find(p => p.productoId === productoId)
    if (p) {
        errorFormulario.value = '' 
        if (p.cantidad <= 1) {
            quitarProducto(productoId)
        } else {
            p.cantidad--
        }
    }
}

const totalPedido = computed(() =>
    formulario.productos.reduce((acc, p) => acc + p.precio * p.cantidad, 0))

function cerrarFormulario() {
    mostrarFormulario.value = false
    formulario.mesaId = 0
    formulario.productos = []
    errorFormulario.value = ''
}

async function guardarPedido() {
    guardando.value = true
    try {
        await $fetch('/api/pedidos', {
            method: 'POST',
            body: {
                mesaId: formulario.mesaId,
                usuarioId: user.value?.id,
                productos: formulario.productos.map(p => ({
                    productoId: p.productoId,
                    cantidad: p.cantidad,
                    observacion: p.observacion
                }))
            }
        })
        cerrarFormulario()
        await refresh()
    } catch (err: any) {
        errorFormulario.value = err?.data?.message || 'No se pudo guardar el pedido'
    } finally {
        guardando.value = false
    }
}

async function cambiarEstado(pedidoId: number, estado: string) {
    await $fetch(`/api/pedidos/${pedidoId}/estado`, {
        method: 'POST',
        body: { estado }
    })
    await refresh()
}

function colorEstado(estado: string) {
    switch (estado) {
        case 'pendiente': return 'bg-yellow-500/20 text-yellow-500'
        case 'en_cocina': return 'bg-blue-500/20 text-blue-400'
        case 'entregado': return 'bg-green-500/20 text-green-400'
        default: return 'bg-gray-500/20 text-gray-400'
    }
}

function formatHora(fecha: Date) {
    return new Date(fecha).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
}

// Cierre de mesa
const pedidoACerrar = ref<Pedido | null>(null)
const mostrarCierre = ref(false)
const metodoPago = ref('efectivo')
const cerrando = ref(false)
const errorCierre = ref('')
const metodosPago = ['efectivo', 'tarjeta']

function abrirCierre(pedido: Pedido) {
    pedidoACerrar.value = pedido
    mostrarCierre.value = true
    errorCierre.value = ''
}

function cerrarCierre() {
    mostrarCierre.value = false
    pedidoACerrar.value = null
    metodoPago.value = 'efectivo'
    errorCierre.value = ''
}

async function cerrarMesa() {
    cerrando.value = true
    errorCierre.value = ''
    try {
        const resultado = await $fetch<{ ok: boolean, venta: { id: number }, total: number }>('/api/ventas', {
            method: 'POST',
            body: {
                pedidoId: pedidoACerrar.value?.id,
                metodoPago: metodoPago.value
            }
        })
        cerrarCierre()
        await refresh()
        await navigateTo(`/ventas/${resultado.venta.id}`)
    } catch (err: any) {
        errorCierre.value = err?.data?.message || 'No se pudo cerrar la mesa'
    } finally {
        cerrando.value = false
    }
}

// Cancelar comanda completa
const cancelando = ref(false)
const mostrarCancelar = ref(false)
const pedidoCancelar = ref<Pedido | null>(null)

function abrirCancelar(pedido: Pedido) {
    pedidoCancelar.value = pedido
    mostrarCancelar.value = true
}

function cerrarCancelar() {
    mostrarCancelar.value = false
    pedidoCancelar.value = null
}

async function cancelarPedido() {
    cancelando.value = true
    try {
        await $fetch(`/api/pedidos/${pedidoCancelar.value?.id}`, { method: 'DELETE' })
        cerrarCancelar()
        await refresh()
    } catch (err: any) {
    } finally {
        cancelando.value = false
    }
}

// Devolver plato
const devolviendo = ref(false)
async function devolverPlato(pedidoId: number, detalleId: number) {
    devolviendo.value = true
    try {
        await $fetch(`/api/pedidos/${pedidoId}/detalle/${detalleId}`, { method: 'DELETE' })
        await refresh()
    } catch (err: any) {
    } finally {
        devolviendo.value = false
    }
}

let intervalId: any = null
onMounted(() => {
    intervalId = setInterval(() => {
        refresh()
    }, 10000) // Se actualiza cada 10 segundos
})

onUnmounted(() => {
    if (intervalId) clearInterval(intervalId)
})
</script>

<template>
    <div class="space-y-8">
        <section class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
                <h1 class="text-3xl font-extrabold text-amber-500 font-sans">Pedidos</h1>
                <p class="mt-1 text-gray-400">
                    {{ user?.rol === 'Garzon' ? 'Tus pedidos activos' : 'Todos los pedidos activos' }}
                </p>
            </div>
            <UButton class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold" @click="mostrarFormulario = true">
                Nuevo Pedido
            </UButton>
        </section>

        <!-- Listado de pedidos activos en salón -->
        <section>
            <div v-if="pedidos?.length === 0" class="text-gray-400 text-sm">
                No hay pedidos activos.
            </div>
            <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div v-for="pedido in pedidos" :key="pedido.id"
                    class="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-3">
                    <div class="flex items-center justify-between">
                        <div>
                            <p class="font-bold text-white text-lg">Mesa {{ pedido.mesa.numero }}</p>
                            <p class="text-xs text-gray-400">
                                Orden #{{ pedido.numeroPedido }} · {{ formatHora(pedido.fecha) }}
                            </p>
                        </div>
                        <span class="text-xs px-2 py-1 rounded-full font-medium" :class="colorEstado(pedido.estado)">
                            {{ pedido.estado.replace('_', ' ') }}
                        </span>
                    </div>
                    <p class="text-sm text-gray-400">Garzón: {{ pedido.usuario.nombre }}</p>

                    <div class="space-y-2">
                        <div v-for="detalle in pedido.detalles" :key="detalle.id"
                            class="bg-gray-800 rounded-xl p-3">
                            <div class="flex justify-between text-sm">
                                <span class="text-gray-300 font-medium">{{ detalle.cantidad }}x {{ detalle.producto.nombre }}</span>
                                <div class="flex items-center gap-2">
                                    <span class="text-amber-500">${{ (detalle.producto.precio * detalle.cantidad).toLocaleString('es-CL') }}</span>
                                    <button
                                        class="text-xs text-red-400 hover:text-red-300 transition-colors"
                                        @click="devolverPlato(pedido.id, detalle.id)">
                                        Devolver
                                    </button>
                                </div>
                            </div>
                            <p v-if="detalle.observacion" class="text-xs text-yellow-400 mt-1">
                                ⚠️ {{ detalle.observacion }}
                            </p>
                        </div>
                    </div>

                    <div class="border-t border-gray-800 pt-2 flex items-center justify-between">
                        <p class="font-bold text-amber-500">
                            ${{ pedido.detalles.reduce((acc, d) => acc + d.producto.precio * d.cantidad, 0).toLocaleString('es-CL') }}
                        </p>
                        <div class="flex gap-2 flex-wrap justify-end">
                            <UButton v-if="pedido.estado === 'pendiente'" size="sm" class="bg-blue-600 text-white hover:bg-blue-500" @click="cambiarEstado(pedido.id, 'en_cocina')">
                                En cocina
                            </UButton>
                            <UButton v-if="pedido.estado === 'en_cocina'" size="sm" class="bg-green-600 text-white hover:bg-green-500" @click="cambiarEstado(pedido.id, 'entregado')">
                                Entregado
                            </UButton>
                            <UButton v-if="pedido.estado === 'entregado'" size="sm" class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold" @click="abrirCierre(pedido)">
                                Cerrar Mesa
                            </UButton>
                            <UButton size="sm" class="bg-red-600 text-white hover:bg-red-500" @click="abrirCancelar(pedido)">
                                Cancelar
                            </UButton>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    </div>

    <!-- Modal Nuevo Pedido (Ancho Ultra-Tablet con UI config de Nuxt UI v3) -->
    <UModal 
        v-model:open="mostrarFormulario" 
        :ui="{ 
            content: 'w-full max-w-[95vw] md:max-w-[90vw] h-[90vh] bg-gray-900 border border-gray-800 rounded-3xl overflow-hidden flex flex-col focus:outline-none' 
        }"
    >
        <template #content>
            <div class="p-6 text-white flex flex-col h-full overflow-hidden">
                
                <!-- Cabecera del Modal (No se achica) -->
                <div class="border-b border-gray-800 pb-3 mb-4 shrink-0">
                    <h2 class="text-2xl font-black text-amber-500 font-sans">Comanda de Pedido</h2>
                    <p class="text-xs text-gray-400 mt-0.5">Selecciona los platos solicitados por la mesa.</p>
                </div>

                <!-- Cuerpo de doble columna flexible -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 overflow-hidden min-h-0">
                    
                    <!-- Lado Izquierdo (Catálogo de Platos con Scroll Independiente - Ocupa el 60%) -->
                    <div class="lg:col-span-7 xl:col-span-8 flex flex-col space-y-6 overflow-y-auto pr-2 h-full">
                        <div v-if="productosDisponiblesPorCategoria.length === 0" class="text-sm text-gray-500 italic">
                            No hay productos disponibles cargados en el menú de hoy.
                        </div>

                        <div v-else v-for="cat in productosDisponiblesPorCategoria" :key="cat.id" class="space-y-3">
                            <!-- Cabecera de Categoría fija arriba de sus tarjetas -->
                            <div class="sticky top-0 bg-gray-900 py-1.5 border-b border-gray-800/80 z-10">
                                <h3 class="text-sm font-black text-amber-500 tracking-wider uppercase flex items-center gap-1.5">
                                    📋 {{ cat.nombre }}
                                </h3>
                            </div>

                            <!-- Grid de Platos en 3 o 4 Columnas (sin cortes de texto) -->
                            <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
                                <div v-for="detalle in cat.items" :key="detalle.id"
                                    class="bg-gray-800 rounded-2xl p-4 border border-gray-700/80 transition-all select-none active:scale-95 flex flex-col justify-between min-h-[120px] shadow-sm"
                                    :class="estaDisponible(detalle) ? 'cursor-pointer hover:border-amber-500/80 hover:bg-gray-850' : 'opacity-40 cursor-not-allowed'"
                                    @click="estaDisponible(detalle) ? agregarProducto(detalle.producto.id, detalle.producto.nombre, detalle.producto.precio, obtenerStockRealDisponible(detalle)) : null">
                                    
                                    <div class="flex justify-between items-start gap-2">
                                        <p class="text-white text-sm font-bold leading-snug break-words">
                                            {{ detalle.producto.nombre }}
                                        </p>
                                        <span v-if="obtenerStockRealDisponible(detalle) === 0" class="text-[9px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded-full font-bold shrink-0">
                                            Agotado
                                        </span>
                                    </div>
                                    
                                    <div class="flex justify-between items-end mt-3 border-t border-gray-750 pt-2 shrink-0">
                                        <p class="text-amber-500 text-sm font-black">${{ detalle.producto.precio.toLocaleString('es-CL') }}</p>
                                        <p class="text-[11px]" :class="estaDisponible(detalle) ? 'text-gray-400' : 'text-red-400 font-bold'">
                                            Disp: {{ obtenerStockRealDisponible(detalle) }}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Lado Derecho (Detalle del Ticket / Comanda de la mesa con Scroll Independiente - Ocupa el 40%) -->
                    <div class="lg:col-span-5 xl:col-span-4 flex flex-col space-y-4 pl-2 border-t lg:border-t-0 lg:border-l border-gray-800 pt-4 lg:pt-0 h-full overflow-hidden">
                        
                        <!-- Selección de Mesa -->
                        <div class="shrink-0">
                            <UFormField label="Mesa de Destino" name="mesaId">
                                <div class="flex gap-2 items-center w-full mt-1.5">
                                    <USelect v-model="formulario.mesaId" :items="mesasOpciones" value-key="value" label-key="label" class="flex-1 text-sm h-11" placeholder="Selecciona mesa" />
                                    <UButton 
                                        size="md" 
                                        class="bg-gray-800 text-amber-500 hover:bg-gray-700 border border-amber-500/30 font-bold h-11 shrink-0 px-4 rounded-xl"
                                        :loading="creandoMesa"
                                        @click="crearNuevaMesa">
                                        + Mesa
                                    </UButton>
                                </div>
                            </UFormField>
                        </div>

                        <!-- Detalle de comanda -->
                        <div class="flex-1 flex flex-col min-h-0 overflow-hidden">
                            <p class="text-sm font-bold text-gray-300 mb-2 shrink-0">Detalle de Comanda</p>
                            
                            <!-- Estado vacío del ticket -->
                            <div v-if="formulario.productos.length === 0" class="flex-1 flex flex-col items-center justify-center border border-dashed border-gray-800 rounded-2xl p-6 text-center text-gray-500 text-xs">
                                <span class="text-4xl mb-2">🛒</span>
                                <p class="px-6 text-sm">Selecciona los platos a la izquierda para armar el pedido de la mesa.</p>
                            </div>

                            <!-- Lista de productos cargados al ticket -->
                            <div v-else class="flex-1 overflow-y-auto space-y-3 pr-1">
                                <div v-for="p in formulario.productos" :key="p.productoId"
                                    class="bg-gray-800/50 border border-gray-800/80 rounded-2xl p-4 space-y-3">
                                    
                                    <div class="flex items-center justify-between gap-3">
                                        <p class="text-white text-sm font-bold break-words flex-1">{{ p.nombre }}</p>
                                        
                                        <div class="flex items-center gap-2 shrink-0">
                                            <button type="button" class="w-8 h-8 rounded-lg bg-gray-700 text-white text-sm flex items-center justify-center hover:bg-gray-600 font-bold active:scale-90"
                                                @click="disminuirCantidad(p.productoId)">-</button>
                                            <span class="text-white text-sm font-extrabold w-5 text-center">{{ p.cantidad }}</span>
                                            <button type="button" class="w-8 h-8 rounded-lg bg-gray-700 text-white text-sm flex items-center justify-center hover:bg-gray-600 font-bold active:scale-90"
                                                @click="aumentarCantidad(p.productoId)">+</button>
                                            <button type="button" class="text-gray-400 hover:text-red-400 text-sm ml-2 font-bold p-1" @click="quitarProducto(p.productoId)">✕</button>
                                        </div>
                                    </div>
                                    
                                    <UInput v-model="p.observacion" placeholder="Ej: sin cebolla, bien frito..." class="w-full text-sm" size="md" />
                                    <p class="text-amber-500 text-sm text-right font-black">${{ (p.precio * p.cantidad).toLocaleString('es-CL') }}</p>
                                </div>
                            </div>
                        </div>

                        <!-- Alerta de errores de stock -->
                        <UAlert v-if="errorFormulario" color="error" variant="soft" :title="errorFormulario" class="text-xs shrink-0" />

                        <!-- Footer con Total y Botones (No se achica) -->
                        <div class="border-t border-gray-800 pt-3 mt-auto space-y-3 shrink-0">
                            <div class="flex justify-between items-center">
                                <span class="text-xs text-gray-400 font-medium">Total Comanda:</span>
                                <span class="text-2xl font-black text-amber-500">${{ totalPedido.toLocaleString('es-CL') }}</span>
                            </div>
                            <div class="flex gap-3 w-full">
                                <UButton color="neutral" variant="subtle" class="flex-1 justify-center font-bold h-12 rounded-xl text-sm" @click="cerrarFormulario">
                                    Cancelar
                                </UButton>
                                <UButton :loading="guardando" :disabled="formulario.productos.length === 0 || formulario.mesaId === 0"
                                    class="flex-1 justify-center bg-amber-500 text-gray-950 hover:bg-amber-400 font-black h-12 rounded-xl text-sm shadow-lg shadow-amber-500/10" @click="guardarPedido">
                                    Enviar Pedido
                                </UButton>
                            </div>
                        </div>

                    </div>
                </div>

            </div>
        </template>
    </UModal>

    <!-- Modal cerrar mesa -->
    <UModal v-model:open="mostrarCierre">
        <template #content>
            <div class="p-6 bg-gray-900 space-y-4">
                <h2 class="text-lg font-medium text-white">Cerrar Mesa {{ pedidoACerrar?.mesa.numero }}</h2>
                <p class="text-gray-400 text-sm">Selecciona el método de pago para finalizar la venta.</p>
                <div class="bg-gray-800 rounded-xl p-4 space-y-2">
                    <div v-for="detalle in pedidoACerrar?.detalles" :key="detalle.id" class="space-y-1">
                        <div class="flex justify-between text-sm">
                            <span class="text-gray-300">{{ detalle.cantidad }}x {{ detalle.producto.nombre }}</span>
                            <span class="text-amber-500">${{ (detalle.producto.precio * detalle.cantidad).toLocaleString('es-CL') }}</span>
                        </div>
                        <p v-if="detalle.observacion" class="text-xs text-yellow-400">
                            ⚠️ {{ detalle.observacion }}
                        </p>
                    </div>
                    <div class="border-t border-gray-700 pt-2 flex justify-between font-bold">
                        <span class="text-white">Total</span>
                        <span class="text-amber-500">
                            ${{ pedidoACerrar?.detalles.reduce((acc, d) => acc + d.producto.precio * d.cantidad, 0).toLocaleString('es-CL') }}
                        </span>
                    </div>
                </div>
                <UFormField label="Método de pago" name="metodoPago">
                    <USelect v-model="metodoPago" :items="metodosPago" class="w-full" />
                </UFormField>
                <UAlert v-if="errorCierre" color="error" variant="soft" :title="errorCierre" />
                <div class="flex justify-end gap-3">
                    <UButton color="neutral" variant="subtle" @click="cerrarCierre">Cancelar</UButton>
                    <UButton :loading="cerrando" class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold" @click="cerrarMesa">
                        Confirmar Pago
                    </UButton>
                </div>
            </div>
        </template>
    </UModal>

    <!-- Modal cancelar comanda -->
    <UModal v-model:open="mostrarCancelar">
        <template #body>
            <div class="p-6 bg-gray-900 space-y-4">
                <h2 class="text-lg font-medium text-white">Cancelar Comanda</h2>
                <p class="text-sm text-gray-400">
                    ¿Estás seguro que deseas cancelar toda la comanda de la
                    <span class="text-white font-medium">Mesa {{ pedidoCancelar?.mesa.numero }}</span>?
                    Esta acción no se puede deshacer.
                </p>
                <div class="flex justify-end gap-3">
                    <UButton color="neutral" variant="subtle" @click="cerrarCancelar">No, mantener</UButton>
                    <UButton :loading="cancelando" class="bg-red-600 text-white hover:bg-red-500" @click="cancelarPedido">
                        Sí, cancelar comanda
                    </UButton>
                </div>
            </div>
        </template>
    </UModal>
</template>