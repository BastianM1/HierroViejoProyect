<script setup lang="ts">
import { z } from 'zod'

definePageMeta({
    layout: 'auth'
})

const schemaLogin = z.object({
    email: z.string().email('Debe ser un correo válido'),
    password: z.string().min(6, 'Mínimo 6 caracteres')
})

const iniciandoSesion = ref(false)
const errorForm = ref('')
const formLogin = reactive({
    email: '',
    password: ''
})

// Obtenemos la referencia reactiva 'user' y la función 'fetch'
const { user, fetch: fetchSession } = useUserSession()

async function login() {
    iniciandoSesion.value = true
    errorForm.value = ''
    try {
        await $fetch('/api/auth/login', {
            method: 'POST',
            body: {
                email: formLogin.email,
                password: formLogin.password
            }
        })
        
        // Actualiza la sesión local con los datos del usuario autenticado
        await fetchSession()

        // Redirección inteligente según el rol guardado en la sesión
        const rol = user.value?.rol
        
        if (rol === 'Cocina') {
            await navigateTo('/cocina')
        } else if (rol === 'Garzon') {
            await navigateTo('/pedidos')
        } else {
            // Administradores u otros roles acceden al panel principal
            await navigateTo('/pedidos')
        }
    } catch (err: any) {
        errorForm.value = err?.data?.message || 'No se pudo iniciar sesión'
    } finally {
        iniciandoSesion.value = false
    }
}
</script>

<template>
    <UCard class="w-full max-w-md border border-gray-800 bg-gray-900 shadow-xl">
        <template #header>
            <div class="space-y-2 text-center">
                <p class="text-sm font-semibold uppercase tracking-widest text-amber-500">
                    Sistema de Gestión
                </p>
                <p class="text-2xl font-bold text-white">
                    Hierro <span class="text-amber-500">Viejo</span>
                </p>
                <p class="text-sm text-gray-400">
                    Ingresa tus credenciales para acceder al sistema.
                </p>
            </div>
        </template>

        <UForm :schema="schemaLogin" :state="formLogin" class="space-y-5" @submit="login">
            <UFormField label="Correo electrónico" name="email">
                <UInput v-model="formLogin.email" placeholder="correo@hierroviejo.cl" size="xl" class="w-full" />
            </UFormField>

            <UFormField label="Contraseña" name="password">
                <UInput v-model="formLogin.password" placeholder="Ingresa tu contraseña" type="password" size="xl" class="w-full" />
            </UFormField>

            <UAlert v-if="errorForm" color="error" variant="soft" :title="errorForm" />

            <UButton type="submit" :loading="iniciandoSesion" block size="xl" class="bg-amber-500 text-gray-950 hover:bg-amber-400 font-bold">
                Ingresar al Sistema
            </UButton>
        </UForm>
    </UCard>
</template>