<script setup lang="ts">
import { z } from 'zod'
import type { Categoria } from '~/types/categoria'

definePageMeta({ layout: 'default' })

const schemaCategoria = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres'),
    descripcion: z.string().optional()
})

const { data: categorias, refresh } = await useFetch<Categoria[]>('/api/categorias')

const mostrarFormulario = ref(false)
const errorFormulario = ref('')
const guardando = ref(false)
const mostrarBorrar = ref(false)
const borrando = ref(false)
const deleteCategoria = ref<Categoria | null>(null)

const editarId = ref<number | null>(null)

const formulario = reactive({
    nombre: '',
    descripcion: ''
})

function reseteo() {
    formulario.nombre = ''
    formulario.descripcion = ''
    editarId.value = null
    errorFormulario.value = ''
}

function cerrarFormulario() {
    mostrarFormulario.value = false
    reseteo()
}

function abrirEditar(categoria: Categoria) {
    editarId.value = categoria.id
    formulario.nombre = categoria.nombre
    formulario.descripcion = categoria.descripcion || ''
    mostrarFormulario.value = true
}

async function guardarCategoria() {
    guardando.value = true
    try {
        const esEditar = editarId.value !== null
        const url = esEditar ? `/api/categorias/${editarId.value}` : '/api/categorias'
        const method = esEditar ? 'PUT' : 'POST'

        await $fetch(url, {
            method,
            body: { 
                nombre: formulario.nombre, 
                descripcion: formulario.descripcion
            }
        })
        cerrarFormulario()
        await refresh()
    } catch (err: any) {
        errorFormulario.value = err?.data?.message || 'No se pudo guardar la categoría'
    } finally {
        guardando.value = false
    }
}

function confirmarBorrar(categoria: Categoria) {
    deleteCategoria.value = categoria
    mostrarBorrar.value = true
}

function cerrarConfirmar() {
    mostrarBorrar.value = false
    deleteCategoria.value = null
}

async function borrarCategoria() {
    borrando.value = true
    try {
        await $fetch(`/api/categorias/${deleteCategoria.value?.id}`, { method: 'DELETE' })
        cerrarConfirmar()
        await refresh()
    } catch (err: any) {
    } finally {
        borrando.value = false
    }
}
</script>

<template>
    <div class="space-y-8">
        <section class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
                <h1 class="text-3xl font-extrabold text-amber-500">Categorías</h1>
                <p class="mt-1 text-gray-400">Consulta en tiempo real los monitores asignados a cada categoría.</p>
            </div>
            <UButton class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold" @click="() => { mostrarFormulario = true }">
                Agregar Categoría
            </UButton>
        </section>

        <section class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div v-for="categoria in categorias" :key="categoria.id"
                class="bg-gray-900 border border-gray-800 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-lg">
                
                <div class="space-y-2">
                    <div class="flex items-start justify-between gap-2">
                        <p class="font-bold text-white text-lg leading-tight">{{ categoria.nombre }}</p>
                        
                        <!-- Badge Informativo que maneja Cocina, Barra, Ambas y Sin Asignar -->
                        <span class="text-xs px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 shrink-0"
                            :class="
                                (categoria as any).destino === 'ambas'
                                    ? 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                                    : (categoria as any).destino === 'barra' 
                                    ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30' 
                                    : (categoria as any).destino === 'cocina'
                                    ? 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                                    : 'bg-gray-800 text-gray-400 border border-gray-700'
                            "
                        >
                            <span class="w-2 h-2 rounded-full animate-pulse" 
                                :class="
                                    (categoria as any).destino === 'ambas'
                                        ? 'bg-purple-400'
                                        : (categoria as any).destino === 'barra' 
                                        ? 'bg-blue-400' 
                                        : (categoria as any).destino === 'cocina'
                                        ? 'bg-amber-500'
                                        : 'bg-gray-500'
                                "
                            ></span>
                            {{ 
                                (categoria as any).destino === 'ambas' 
                                    ? '🔥 Cocina + Barra' 
                                    : (categoria as any).destino === 'barra' 
                                    ? '🍺 En Barra' 
                                    : (categoria as any).destino === 'cocina'
                                    ? '🍳 En Cocina'
                                    : '⚪ Sin Asignar'
                            }}
                        </span>
                    </div>

                    <p class="text-sm text-gray-400">{{ categoria.descripcion || 'Sin descripción' }}</p>
                </div>

                <div class="flex items-center justify-between border-t border-gray-800/80 pt-3 mt-1">
                    <span class="text-xs text-gray-500">
                        Destino: 
                        <strong class="text-gray-300">
                            {{ 
                                (categoria as any).destino === 'ambas'
                                    ? 'Cocina y Barra simultáneamente'
                                    : (categoria as any).destino === 'barra' 
                                    ? 'Monitor de Barra' 
                                    : (categoria as any).destino === 'cocina'
                                    ? 'Monitor de Cocina'
                                    : 'Sin monitor activo'
                            }}
                        </strong>
                    </span>

                    <div class="flex gap-2 shrink-0">
                        <UButton color="neutral" variant="subtle" size="sm" @click="abrirEditar(categoria)">
                            Editar
                        </UButton>
                        <UButton color="neutral" variant="subtle" size="sm" class="hover:text-red-400 transition-colors" @click="confirmarBorrar(categoria)">
                            Borrar
                        </UButton>
                    </div>
                </div>
            </div>
        </section>
    </div>

    <!-- Modal agregar / editar -->
    <UModal v-model:open="mostrarFormulario">
        <template #content>
            <div class="p-6 bg-gray-900">
                <h2 class="text-lg font-medium text-white mb-1">
                    {{ editarId ? 'Editar Categoría' : 'Agregar Categoría' }}
                </h2>
                <p class="text-sm text-gray-400 mb-4">Ingresa los datos correspondientes.</p>
                <UForm :schema="schemaCategoria" :state="formulario" class="space-y-4" @submit="guardarCategoria">
                    <UFormField label="Nombre" name="nombre">
                        <UInput v-model="formulario.nombre" class="w-full" placeholder="Ej: Bebestibles" />
                    </UFormField>
                    <UFormField label="Descripción" name="descripcion">
                        <UInput v-model="formulario.descripcion" class="w-full" placeholder="Ej: Jugos, bebidas y tragos" />
                    </UFormField>

                    <UAlert v-if="errorFormulario" color="error" variant="soft" :title="errorFormulario" />
                    <div class="flex justify-end gap-3 pt-2">
                        <UButton type="button" color="neutral" variant="subtle" @click="cerrarFormulario">
                            Cancelar
                        </UButton>
                        <UButton type="submit" :loading="guardando" class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold">
                            Guardar
                        </UButton>
                    </div>
                </UForm>
            </div>
        </template>
    </UModal>

    <!-- Modal borrar -->
    <UModal v-model:open="mostrarBorrar">
        <template #body>
            <div class="p-6 bg-gray-900">
                <h2 class="text-lg font-medium text-white mb-1">Borrar Categoría</h2>
                <p class="text-sm text-gray-400 mb-4">
                    {{ deleteCategoria ? `¿Estás seguro que deseas borrar "${deleteCategoria.nombre}"?` : '' }}
                </p>
                <div class="flex justify-end gap-3">
                    <UButton color="neutral" variant="subtle" @click="cerrarConfirmar">Cancelar</UButton>
                    <UButton :loading="borrando" class="bg-red-600 text-white hover:bg-red-500" @click="borrarCategoria">
                        Borrar
                    </UButton>
                </div>
            </div>
        </template>
    </UModal>
</template>