<script setup lang="ts">
import { z } from 'zod'
import type { Usuario } from '~/types/usuario'

definePageMeta({ layout: 'default' })

const schemaNuevoUsuario = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres'),
    email: z.string().email('Correo inválido'),
    password: z.string().min(6, 'Mínimo 6 caracteres'),
    rol: z.string().min(1, 'Selecciona un rol')
})

const { data: usuarios, refresh } = await useFetch<Usuario[]>('/api/usuarios')

// Actualizado: Agregado 'Cocina'
const roles = ['Administrador', 'Garzon', 'Cocina']
const mostrarFormulario = ref(false)
const errorFormulario = ref('')
const guardandoUsuario = ref(false)
const mostrarBorrar = ref(false)
const borrandoUsuario = ref(false)
const deleteUsuario = ref<Usuario | null>(null)

const formularioUsuario = reactive({
    nombre: '',
    email: '',
    password: '',
    rol: roles[0]
})

function reseteoFormulario() {
    formularioUsuario.nombre = ''
    formularioUsuario.email = ''
    formularioUsuario.password = ''
    formularioUsuario.rol = roles[0]
    errorFormulario.value = ''
}

function cerrarFormulario() {
    mostrarFormulario.value = false
    reseteoFormulario()
}

async function guardarUsuario() {
    guardandoUsuario.value = true
    errorFormulario.value = ''
    try {
        await $fetch('/api/usuarios', {
            method: 'POST',
            body: {
                email: formularioUsuario.email,
                password: formularioUsuario.password,
                nombre: formularioUsuario.nombre,
                rol: formularioUsuario.rol
            }
        })
        cerrarFormulario()
        await refresh()
    } catch (err: any) {
        errorFormulario.value = err?.data?.message || 'No se pudo guardar el usuario'
    } finally {
        guardandoUsuario.value = false
    }
}

function confirmarBorrar(usuario: Usuario) {
    deleteUsuario.value = usuario
    mostrarBorrar.value = true
}

function cerrarConfirmar() {
    mostrarBorrar.value = false
    deleteUsuario.value = null
}

async function borrarUsuario() {
    borrandoUsuario.value = true
    try {
        await $fetch(`/api/usuarios/${deleteUsuario.value?.id}`, { method: 'DELETE' })
        cerrarConfirmar()
        await refresh()
    } catch (err: any) {
    } finally {
        borrandoUsuario.value = false
    }
}
</script>

<template>
    <div class="space-y-8">
        <section class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
                <h1 class="text-3xl font-extrabold text-amber-500">Usuarios</h1>
                <p class="mt-1 text-gray-400">Gestiona las cuentas de acceso al sistema.</p>
            </div>
            <UButton class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold" @click="mostrarFormulario = true">
                Agregar Usuario
            </UButton>
        </section>

        <section class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div v-for="usuario in usuarios" :key="usuario.id"
                class="bg-gray-900 border border-gray-800 rounded-2xl p-5 flex items-center justify-between gap-4">
                <div>
                    <p class="font-medium text-white">{{ usuario.nombre }}</p>
                    <p class="text-sm text-gray-400">{{ usuario.email }}</p>
                    <!-- Estilos actualizados para mostrar el rol de cocina en azul -->
                    <p class="text-xs mt-1 px-2 py-0.5 rounded-full inline-block font-semibold"
                        :class="usuario.rol === 'Administrador' 
                            ? 'bg-amber-500/20 text-amber-500' 
                            : usuario.rol === 'Cocina' 
                            ? 'bg-blue-500/20 text-blue-400' 
                            : 'bg-gray-800 text-gray-300'">
                        {{ usuario.rol }}
                    </p>
                </div>
                <UButton color="neutral" variant="subtle" @click="confirmarBorrar(usuario)">
                    Borrar
                </UButton>
            </div>
        </section>
    </div>

    <!-- Modal agregar usuario -->
    <UModal v-model:open="mostrarFormulario">
        <template #content>
            <div class="p-6 bg-gray-900">
                <h2 class="text-lg font-medium text-white mb-1">Agregar Usuario</h2>
                <p class="text-sm text-gray-400 mb-4">Completa los datos para registrar un nuevo usuario.</p>
                <UForm :schema="schemaNuevoUsuario" :state="formularioUsuario" class="space-y-4" @submit="guardarUsuario">
                    <UFormField label="Nombre completo" name="nombre">
                        <UInput v-model="formularioUsuario.nombre" class="w-full" placeholder="Ej: Juan Pérez" />
                    </UFormField>
                    <UFormField label="Correo electrónico" name="email">
                        <UInput v-model="formularioUsuario.email" class="w-full" placeholder="correo@hierroviejo.cl" />
                    </UFormField>
                    <UFormField label="Contraseña" name="password">
                        <UInput v-model="formularioUsuario.password" type="password" class="w-full" placeholder="Mínimo 6 caracteres" />
                    </UFormField>
                    <UFormField label="Rol" name="rol">
                        <USelect v-model="formularioUsuario.rol" :items="roles" class="w-full" />
                    </UFormField>
                    <UAlert v-if="errorFormulario" color="error" variant="soft" :title="errorFormulario" />
                    <div class="flex justify-end gap-3 pt-2">
                        <UButton type="button" color="neutral" variant="subtle" @click="cerrarFormulario">
                            Cancelar
                        </UButton>
                        <UButton type="submit" :loading="guardandoUsuario" class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold">
                            Agregar Usuario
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
                <h2 class="text-lg font-medium text-white mb-1">Borrar Usuario</h2>
                <p class="text-sm text-gray-400 mb-4">
                    {{ deleteUsuario ? `¿Estás seguro que deseas borrar a ${deleteUsuario.nombre}?` : '' }}
                </p>
                <div class="flex justify-end gap-3">
                    <UButton color="neutral" variant="subtle" @click="cerrarConfirmar">Cancelar</UButton>
                    <UButton :loading="borrandoUsuario" class="bg-red-600 text-white hover:bg-red-500" @click="borrarUsuario">
                        Borrar
                    </UButton>
                </div>
            </div>
        </template>
    </UModal>
</template>