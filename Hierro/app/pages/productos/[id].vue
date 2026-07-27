<script setup lang="ts">
import type { Producto } from '~/types/producto'
import type { MateriaPrima } from '~/types/materiaPrima'

definePageMeta({ layout: 'default' })

const route = useRoute()
const id = Number(route.params.id)

const { data: producto, refresh } = await useFetch<Producto>(`/api/productos/${id}`)
const { data: materias } = await useFetch<MateriaPrima[]>('/api/materias-primas')

const mostrarFormulario = ref(false)
const errorFormulario = ref('')
const guardando = ref(false)
const borrando = ref(false)

// Estado para el filtro de categoría
const categoriaSeleccionada = ref('Todas')

const formulario = reactive({
    materiaPrimaId: 0,
    cantidad: 0,
    unidadMedida: 'kg'
})

const unidades = ['kg', 'g', 'L', 'ml', 'unidad']

// 1. Obtener de forma reactiva las categorías únicas de materias primas registradas
const categoriasInsumos = computed(() => {
    if (!materias.value) return ['Todas']
    const lista = materias.value.map(m => m.categoria)
    return ['Todas', ...new Set(lista)]
})

// 2. Filtrar dinámicamente las materias primas según la categoría seleccionada
const materiasOpciones = computed(() => {
    if (!materias.value) return []
    let filtradas = materias.value
    if (categoriaSeleccionada.value !== 'Todas') {
        filtradas = filtradas.filter(m => m.categoria === categoriaSeleccionada.value)
    }
    return filtradas.map(m => ({ label: `${m.nombre} (${m.unidadMedida})`, value: m.id }))
})

// 3. Auto-seleccionar la unidad de medida real de la materia prima al ser elegida
watch(() => formulario.materiaPrimaId, (newId) => {
    if (newId) {
        const mpSelected = materias.value?.find(m => m.id === newId)
        if (mpSelected) {
            formulario.unidadMedida = mpSelected.unidadMedida
        }
    }
})

// 4. Limpiar selección de insumo si se cambia de categoría para evitar inconsistencias
watch(categoriaSeleccionada, () => {
    formulario.materiaPrimaId = 0
})

function reseteo() {
    formulario.materiaPrimaId = 0
    formulario.cantidad = 0
    formulario.unidadMedida = 'kg'
    categoriaSeleccionada.value = 'Todas'
    errorFormulario.value = ''
}

function cerrarFormulario() {
    mostrarFormulario.value = false
    reseteo()
}

async function guardarIngrediente() {
    guardando.value = true
    try {
        await $fetch('/api/ingredientes', {
            method: 'POST',
            body: {
                productoId: id,
                materiaPrimaId: formulario.materiaPrimaId,
                cantidad: formulario.cantidad,
                unidadMedida: formulario.unidadMedida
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

async function borrarIngrediente(ingredienteId: number) {
    borrando.value = true
    try {
        await $fetch(`/api/ingredientes/${ingredienteId}`, { method: 'DELETE' })
        await refresh()
    } catch (err: any) {
    } finally {
        borrando.value = false
    }
}
</script>

<template>
    <div class="space-y-8">
        <div class="flex items-center gap-4">
            <NuxtLink to="/productos" class="text-gray-400 hover:text-white transition-colors">
                ← Volver a productos
            </NuxtLink>
        </div>

        <section>
            <h1 class="text-3xl font-extrabold text-amber-500">{{ producto?.nombre }}</h1>
            <p class="mt-1 text-gray-400">{{ producto?.descripcion || 'Sin descripción' }}</p>
            <p class="text-amber-500 font-bold mt-1">${{ producto?.precio.toLocaleString('es-CL') }}</p>
            <p class="text-xs mt-1 px-2 py-0.5 rounded-full inline-block bg-amber-500/20 text-amber-500">
                {{ producto?.categoria.nombre }}
            </p>
        </section>

        <section class="space-y-4">
            <div class="flex items-center justify-between">
                <h2 class="text-xl font-bold text-white">Ingredientes de la Receta</h2>
                <UButton class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold" @click="mostrarFormulario = true">
                    Agregar Ingrediente
                </UButton>
            </div>

            <div v-if="producto?.ingredientes.length === 0" class="text-gray-400 text-sm">
                No hay ingredientes asociados a este producto.
            </div>

            <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                <div v-for="ingrediente in producto?.ingredientes" :key="ingrediente.id"
                    class="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex items-center justify-between">
                    <div>
                        <p class="font-medium text-white">{{ ingrediente.materiaPrima.nombre }}</p>
                        <p class="text-sm text-gray-400">{{ ingrediente.cantidad }} {{ ingrediente.unidadMedida }}</p>
                    </div>
                    <UButton color="neutral" variant="subtle" size="sm" @click="borrarIngrediente(ingrediente.id)">
                        Borrar
                    </UButton>
                </div>
            </div>
        </section>
    </div>

    <!-- Modal agregar ingrediente -->
    <UModal v-model:open="mostrarFormulario">
        <template #content>
            <div class="p-6 bg-gray-900">
                <h2 class="text-lg font-medium text-white mb-1">Agregar Ingrediente</h2>
                <p class="text-sm text-gray-400 mb-4">Asocia una materia prima a este producto.</p>
                <div class="space-y-4">
                    
                    <!-- Filtro inteligente de categoría -->
                    <UFormField label="Filtrar por Categoría de Insumo" name="categoriaFiltro">
                        <USelect
                            v-model="categoriaSeleccionada"
                            :items="categoriasInsumos"
                            class="w-full"
                        />
                    </UFormField>

                    <!-- Listado dinámico filtrado -->
                    <UFormField label="Materia Prima" name="materiaPrimaId">
                        <USelect
                            v-model="formulario.materiaPrimaId"
                            :items="materiasOpciones"
                            value-key="value"
                            label-key="label"
                            class="w-full"
                            :placeholder="categoriaSeleccionada === 'Todas' ? 'Selecciona una materia prima' : `Insumos de: ${categoriaSeleccionada}`"
                        />
                    </UFormField>

                    <UFormField label="Cantidad" name="cantidad">
                        <UInput v-model="formulario.cantidad" type="number" class="w-full" placeholder="0" />
                    </UFormField>

                    <UFormField label="Unidad de medida" name="unidadMedida">
                        <USelect v-model="formulario.unidadMedida" :items="unidades" class="w-full" />
                    </UFormField>

                    <UAlert v-if="errorFormulario" color="error" variant="soft" :title="errorFormulario" />

                    <div class="flex justify-end gap-3 pt-2">
                        <UButton type="button" color="neutral" variant="subtle" @click="cerrarFormulario">
                            Cancelar
                        </UButton>
                        <UButton :loading="guardando" :disabled="formulario.materiaPrimaId === 0 || formulario.cantidad <= 0" class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold" @click="guardarIngrediente">
                            Agregar
                        </UButton>
                    </div>
                </div>
            </div>
        </template>
    </UModal>
</template>