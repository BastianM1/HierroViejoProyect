<script setup lang="ts">
import { z } from 'zod'
import type { MateriaPrima } from '~/types/materiaPrima'
import type { AjusteStock } from '~/types/ajusteStock'

definePageMeta({ layout: 'default' })

const schema = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres'),
    categoria: z.string().min(1, 'Selecciona una categoría'),
    unidadMedida: z.string().min(1, 'Selecciona una unidad'),
    cantidadDisponible: z.number().min(0, 'Debe ser mayor o igual a 0'),
    stockMinimo: z.number().min(0, 'Debe ser mayor o igual a 0'),
    fechaVencimiento: z.string().optional()
})

const { data: materias, refresh } = await useFetch<MateriaPrima[]>('/api/materias-primas')

const unidades = ['kg', 'g', 'L', 'ml', 'unidad']
const categorias = ['General', 'Ingredientes cocina', 'Bebestibles', 'Postres', 'Condimentos']

const mostrarFormulario = ref(false)
const errorFormulario = ref('')
const guardando = ref(false)
const mostrarBorrar = ref(false)
const borrando = ref(false)
const deleteMateria = ref<MateriaPrima | null>(null)

const formulario = reactive({
    nombre: '',
    categoria: categorias[0],
    unidadMedida: unidades[0],
    cantidadDisponible: 0,
    stockMinimo: 0,
    fechaVencimiento: ''
})

const materiasPorCategoria = computed(() => {
    const grupos: Record<string, MateriaPrima[]> = {}
    materias.value?.forEach(m => {
        if (!grupos[m.categoria]) grupos[m.categoria] = []
        grupos[m.categoria].push(m)
    })
    return grupos
})

function reseteo() {
    formulario.nombre = ''
    formulario.categoria = categorias[0]
    formulario.unidadMedida = unidades[0]
    formulario.cantidadDisponible = 0
    formulario.stockMinimo = 0
    formulario.fechaVencimiento = ''
    errorFormulario.value = ''
}

function cerrarFormulario() {
    mostrarFormulario.value = false
    reseteo()
}

async function guardar() {
    guardando.value = true
    try {
        await $fetch('/api/materias-primas', {
            method: 'POST',
            body: {
                nombre: formulario.nombre,
                categoria: formulario.categoria,
                unidadMedida: formulario.unidadMedida,
                cantidadDisponible: formulario.cantidadDisponible,
                stockMinimo: formulario.stockMinimo,
                fechaVencimiento: formulario.fechaVencimiento || null
            }
        })
        cerrarFormulario()
        await refresh()
    } catch (err: any) {
        errorFormulario.value = err?.data?.message || 'No se pudo guardar'
    } finally {
        guardando.value = false
    }
}

function confirmarBorrar(materia: MateriaPrima) {
    deleteMateria.value = materia
    mostrarBorrar.value = true
}

function cerrarConfirmar() {
    mostrarBorrar.value = false
    deleteMateria.value = null
}

async function borrar() {
    borrando.value = true
    try {
        await $fetch(`/api/materias-primas/${deleteMateria.value?.id}`, { method: 'DELETE' })
        cerrarConfirmar()
        await refresh()
    } catch (err: any) {
    } finally {
        borrando.value = false
    }
}

// Ajuste de stock
const mostrarAjuste = ref(false)
const ajustando = ref(false)
const materiaAjuste = ref<MateriaPrima | null>(null)
const tiposAjuste = ['entrada', 'salida']

const formularioAjuste = reactive({
    cantidad: 0,
    tipo: 'entrada',
    motivo: ''
})

function abrirAjuste(materia: MateriaPrima) {
    materiaAjuste.value = materia
    mostrarAjuste.value = true
}

function cerrarAjuste() {
    mostrarAjuste.value = false
    materiaAjuste.value = null
    formularioAjuste.cantidad = 0
    formularioAjuste.tipo = 'entrada'
    formularioAjuste.motivo = ''
}

async function guardarAjuste() {
    ajustando.value = true
    try {
        await $fetch(`/api/materias-primas/${materiaAjuste.value?.id}/ajuste`, {
            method: 'POST',
            body: {
                cantidad: formularioAjuste.cantidad,
                tipo: formularioAjuste.tipo,
                motivo: formularioAjuste.motivo
            }
        })
        cerrarAjuste()
        await refresh()
    } catch (err: any) {
    } finally {
        ajustando.value = false
    }
}

// Historial
const mostrarHistorial = ref(false)
const materiaHistorial = ref<MateriaPrima | null>(null)
const historial = ref<AjusteStock[]>([])
const cargandoHistorial = ref(false)

async function abrirHistorial(materia: MateriaPrima) {
    materiaHistorial.value = materia
    mostrarHistorial.value = true
    cargandoHistorial.value = true
    try {
        historial.value = await $fetch(`/api/materias-primas/${materia.id}/historial`)
    } catch (err: any) {
    } finally {
        cargandoHistorial.value = false
    }
}

function cerrarHistorial() {
    mostrarHistorial.value = false
    materiaHistorial.value = null
    historial.value = []
}
</script>

<template>
    <div class="space-y-8">
        <section class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
                <h1 class="text-3xl font-extrabold text-amber-500">Materias Primas</h1>
                <p class="mt-1 text-gray-400">Controla el inventario de ingredientes del restaurante.</p>
            </div>
            <UButton class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold" @click="mostrarFormulario = true">
                Agregar Materia Prima
            </UButton>
        </section>

        <!-- Agrupado por categoría -->
        <div class="space-y-8">
            <section v-for="(items, categoria) in materiasPorCategoria" :key="categoria">
                <h2 class="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <span class="w-2 h-2 rounded-full bg-amber-500 inline-block"></span>
                    {{ categoria }}
                </h2>
                <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <div v-for="materia in items" :key="materia.id"
                        class="bg-gray-900 border rounded-2xl p-5"
                        :class="materia.cantidadDisponible <= materia.stockMinimo ? 'border-red-500' : 'border-gray-800'">
                        <div class="flex items-start justify-between">
                            <div>
                                <p class="font-medium text-white">{{ materia.nombre }}</p>
                                <p class="text-sm text-gray-400">{{ materia.unidadMedida }}</p>
                            </div>
                            <div class="flex gap-2">
                                <UButton color="neutral" variant="subtle" size="sm" @click="abrirHistorial(materia)">
                                    Historial
                                </UButton>
                                <UButton color="neutral" variant="subtle" size="sm" @click="abrirAjuste(materia)">
                                    Ajustar
                                </UButton>
                                <UButton color="neutral" variant="subtle" size="sm" @click="confirmarBorrar(materia)">
                                    Borrar
                                </UButton>
                            </div>
                        </div>
                        <div class="mt-3 grid grid-cols-2 gap-2 text-sm">
                            <div class="bg-gray-800 rounded-lg p-2">
                                <p class="text-gray-400 text-xs">Disponible</p>
                                <p class="font-semibold" :class="materia.cantidadDisponible <= materia.stockMinimo ? 'text-red-400' : 'text-white'">
                                    {{ materia.cantidadDisponible }} {{ materia.unidadMedida }}
                                </p>
                            </div>
                            <div class="bg-gray-800 rounded-lg p-2">
                                <p class="text-gray-400 text-xs">Stock mínimo</p>
                                <p class="font-semibold text-white">{{ materia.stockMinimo }} {{ materia.unidadMedida }}</p>
                            </div>
                        </div>
                        <div v-if="materia.cantidadDisponible <= materia.stockMinimo" class="mt-2 text-xs text-red-400 font-medium">
                            ⚠️ Stock crítico
                        </div>
                    </div>
                </div>
            </section>
        </div>
    </div>

    <!-- Modal agregar -->
    <UModal v-model:open="mostrarFormulario">
        <template #content>
            <div class="p-6 bg-gray-900">
                <h2 class="text-lg font-medium text-white mb-1">Agregar Materia Prima</h2>
                <p class="text-sm text-gray-400 mb-4">Ingresa los datos del ingrediente.</p>
                <UForm :schema="schema" :state="formulario" class="space-y-4" @submit="guardar">
                    <UFormField label="Nombre" name="nombre">
                        <UInput v-model="formulario.nombre" class="w-full" placeholder="Ej: Carne de res" />
                    </UFormField>
                    <UFormField label="Categoría" name="categoria">
                        <USelect v-model="formulario.categoria" :items="categorias" class="w-full" />
                    </UFormField>
                    <UFormField label="Unidad de medida" name="unidadMedida">
                        <USelect v-model="formulario.unidadMedida" :items="unidades" class="w-full" />
                    </UFormField>
                    <UFormField label="Cantidad disponible" name="cantidadDisponible">
                        <UInput v-model="formulario.cantidadDisponible" type="number" class="w-full" />
                    </UFormField>
                    <UFormField label="Stock mínimo" name="stockMinimo">
                        <UInput v-model="formulario.stockMinimo" type="number" class="w-full" />
                    </UFormField>
                    <UFormField label="Fecha de vencimiento" name="fechaVencimiento">
                        <UInput v-model="formulario.fechaVencimiento" type="date" class="w-full" />
                    </UFormField>
                    <UAlert v-if="errorFormulario" color="error" variant="soft" :title="errorFormulario" />
                    <div class="flex justify-end gap-3 pt-2">
                        <UButton type="button" color="neutral" variant="subtle" @click="cerrarFormulario">
                            Cancelar
                        </UButton>
                        <UButton type="submit" :loading="guardando" class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold">
                            Agregar
                        </UButton>
                    </div>
                </UForm>
            </div>
        </template>
    </UModal>

    <!-- Modal confirmar borrar -->
    <UModal v-model:open="mostrarBorrar">
        <template #body>
            <div class="p-6 bg-gray-900">
                <h2 class="text-lg font-medium text-white mb-1">Borrar Materia Prima</h2>
                <p class="text-sm text-gray-400 mb-4">
                    {{ deleteMateria ? `¿Estás seguro que deseas borrar "${deleteMateria.nombre}"?` : '' }}
                </p>
                <div class="flex justify-end gap-3">
                    <UButton color="neutral" variant="subtle" @click="cerrarConfirmar">Cancelar</UButton>
                    <UButton :loading="borrando" class="bg-red-600 text-white hover:bg-red-500" @click="borrar">
                        Borrar
                    </UButton>
                </div>
            </div>
        </template>
    </UModal>

    <!-- Modal ajuste de stock -->
    <UModal v-model:open="mostrarAjuste">
        <template #content>
            <div class="p-6 bg-gray-900 space-y-4">
                <h2 class="text-lg font-medium text-white">Ajustar Stock</h2>
                <p class="text-sm text-gray-400">
                    {{ materiaAjuste?.nombre }} — Stock actual:
                    <span class="text-amber-500 font-bold">{{ materiaAjuste?.cantidadDisponible }} {{ materiaAjuste?.unidadMedida }}</span>
                </p>
                <UFormField label="Tipo de ajuste" name="tipo">
                    <USelect v-model="formularioAjuste.tipo" :items="tiposAjuste" class="w-full" />
                </UFormField>
                <UFormField label="Cantidad" name="cantidad">
                    <UInput v-model="formularioAjuste.cantidad" type="number" class="w-full" placeholder="0" />
                </UFormField>
                <UFormField label="Motivo" name="motivo">
                    <UInput v-model="formularioAjuste.motivo" class="w-full" placeholder="Ej: Compra proveedor, merma..." />
                </UFormField>
                <div class="flex justify-end gap-3">
                    <UButton color="neutral" variant="subtle" @click="cerrarAjuste">Cancelar</UButton>
                    <UButton :loading="ajustando" class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold" @click="guardarAjuste">
                        Guardar Ajuste
                    </UButton>
                </div>
            </div>
        </template>
    </UModal>

    <!-- Modal historial -->
    <UModal v-model:open="mostrarHistorial">
        <template #content>
            <div class="p-6 bg-gray-900 space-y-4">
                <h2 class="text-lg font-medium text-white">Historial de {{ materiaHistorial?.nombre }}</h2>
                <div v-if="cargandoHistorial" class="text-gray-400 text-sm">Cargando...</div>
                <div v-else-if="historial.length === 0" class="text-gray-400 text-sm">
                    No hay registros de ajustes.
                </div>
                <div v-else class="space-y-2 max-h-80 overflow-y-auto">
                    <div v-for="ajuste in historial" :key="ajuste.id"
                        class="bg-gray-800 rounded-xl p-3">
                        <div class="flex items-center justify-between">
                            <p class="text-sm font-medium" :class="ajuste.tipo === 'entrada' ? 'text-green-400' : 'text-red-400'">
                                {{ ajuste.tipo === 'entrada' ? '▲ Entrada' : '▼ Salida' }}
                                {{ ajuste.cantidad }} {{ materiaHistorial?.unidadMedida }}
                            </p>
                            <p class="text-xs text-gray-500">{{ new Date(ajuste.fecha).toLocaleString('es-CL') }}</p>
                        </div>
                        <p v-if="ajuste.motivo" class="text-xs text-gray-400 mt-1">{{ ajuste.motivo }}</p>
                    </div>
                </div>
                <div class="flex justify-end">
                    <UButton color="neutral" variant="subtle" @click="cerrarHistorial">Cerrar</UButton>
                </div>
            </div>
        </template>
    </UModal>
</template>