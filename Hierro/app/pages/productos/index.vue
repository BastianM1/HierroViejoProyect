<script setup lang="ts">
import { z } from 'zod'
import type { Producto } from '~/types/producto'
import type { Categoria } from '~/types/categoria'

definePageMeta({ layout: 'default' })

const schema = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres'),
    precio: z.number().min(1, 'El precio debe ser mayor a 0'),
    categoriaId: z.number().min(1, 'Selecciona una categoría'),
    descripcion: z.string().optional()
})

const { data: productos, refresh } = await useFetch<Producto[]>('/api/productos')
const { data: categorias } = await useFetch<Categoria[]>('/api/categorias')

const mostrarFormulario = ref(false)
const errorFormulario = ref('')
const guardando = ref(false)
const mostrarBorrar = ref(false)
const borrando = ref(false)
const deleteProducto = ref<Producto | null>(null)

const formulario = reactive({
    nombre: '',
    descripcion: '',
    precio: 0,
    categoriaId: 0
})

const categoriasOpciones = computed(() =>
    categorias.value?.map(c => ({ label: c.nombre, value: c.id })) ?? []
)

// Agrupación dinámica de productos por categoría
const productosPorCategoria = computed(() => {
    if (!categorias.value) return []
    return categorias.value.map(cat => ({
        id: cat.id,
        nombre: cat.nombre,
        descripcion: cat.descripcion,
        items: productos.value?.filter(p => p.categoriaId === cat.id) ?? []
    }))
})

function reseteo() {
    formulario.nombre = ''
    formulario.descripcion = ''
    formulario.precio = 0
    formulario.categoriaId = 0
    errorFormulario.value = ''
}

function cerrarFormulario() {
    mostrarFormulario.value = false
    reseteo()
}

async function guardar() {
    guardando.value = true
    try {
        await $fetch('/api/productos', {
            method: 'POST',
            body: {
                nombre: formulario.nombre,
                descripcion: formulario.descripcion,
                precio: formulario.precio,
                categoriaId: formulario.categoriaId
            }
        })
        cerrarFormulario()
        await refresh()
    } catch (err: any) {
        errorFormulario.value = err?.data?.message || 'No se pudo guardar el producto'
    } finally {
        guardando.value = false
    }
}

function confirmarBorrar(producto: Producto) {
    deleteProducto.value = producto
    mostrarBorrar.value = true
}

function cerrarConfirmar() {
    mostrarBorrar.value = false
    deleteProducto.value = null
}

async function borrar() {
    borrando.value = true
    try {
        await $fetch(`/api/productos/${deleteProducto.value?.id}`, { method: 'DELETE' })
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
        <!-- Encabezado superior -->
        <section class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
                <h1 class="text-3xl font-extrabold text-amber-500">Productos</h1>
                <p class="mt-1 text-gray-400">Administra los platos del menú del restaurante.</p>
            </div>
            <UButton class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold" @click="mostrarFormulario = true">
                Agregar Producto
            </UButton>
        </section>

        <!-- Secciones agrupadas por categoría -->
        <div class="space-y-10">
            <div v-for="cat in productosPorCategoria" :key="cat.id" class="space-y-4">
                <!-- Título e icono de la categoría -->
                <div class="border-b border-gray-800 pb-2">
                    <h2 class="text-xl font-bold text-amber-500 flex items-center gap-2">
                        📁 {{ cat.nombre }}
                    </h2>
                    <p v-if="cat.descripcion" class="text-xs text-gray-500 mt-0.5">
                        {{ cat.descripcion }}
                    </p>
                </div>

                <!-- Estado vacío de la categoría -->
                <div v-if="cat.items.length === 0" class="text-sm text-gray-500 italic pl-2">
                    No hay productos registrados en esta categoría.
                </div>

                <!-- Grid de productos correspondientes a la categoría -->
                <div v-else class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <div v-for="producto in cat.items" :key="producto.id"
                        class="bg-gray-900 border border-gray-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
                        <div>
                            <p class="font-bold text-white text-lg">{{ producto.nombre }}</p>
                            <p class="text-sm text-gray-400 mt-1 leading-relaxed">
                                {{ producto.descripcion || 'Sin descripción' }}
                            </p>
                        </div>
                        
                        <div class="border-t border-gray-800 pt-3 flex items-center justify-between">
                            <p class="text-xl font-black text-amber-500">
                                ${{ producto.precio.toLocaleString('es-CL') }}
                            </p>
                            <div class="flex gap-2">
                                <NuxtLink :to="`/productos/${producto.id}`">
                                    <UButton color="neutral" variant="subtle" size="sm" class="font-bold">
                                        Ingredientes
                                    </UButton>
                                </NuxtLink>
                                <UButton color="neutral" variant="subtle" size="sm" class="hover:text-red-400 font-bold transition-colors" @click="confirmarBorrar(producto)">
                                    Borrar
                                </UButton>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal agregar producto -->
    <UModal v-model:open="mostrarFormulario">
        <template #content>
            <div class="p-6 bg-gray-900">
                <h2 class="text-lg font-medium text-white mb-1">Agregar Producto</h2>
                <p class="text-sm text-gray-400 mb-4">Ingresa los datos del nuevo plato.</p>
                <UForm :schema="schema" :state="formulario" class="space-y-4" @submit="guardar">
                    <UFormField label="Nombre" name="nombre">
                        <UInput v-model="formulario.nombre" class="w-full" placeholder="Ej: Chorrillana" />
                    </UFormField>
                    <UFormField label="Descripción" name="descripcion">
                        <UInput v-model="formulario.descripcion" class="w-full" placeholder="Descripción del plato" />
                    </UFormField>
                    <UFormField label="Precio" name="precio">
                        <UInput v-model="formulario.precio" type="number" class="w-full" placeholder="0" />
                    </UFormField>
                    <UFormField label="Categoría" name="categoriaId">
                        <USelect
                            v-model="formulario.categoriaId"
                            :items="categoriasOpciones"
                            value-key="value"
                            label-key="label"
                            class="w-full"
                        />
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
                <h2 class="text-lg font-medium text-white mb-1">Borrar Producto</h2>
                <p class="text-sm text-gray-400 mb-4">
                    {{ deleteProducto ? `¿Estás seguro que deseas borrar "${deleteProducto.nombre}"?` : '' }}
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
</template>