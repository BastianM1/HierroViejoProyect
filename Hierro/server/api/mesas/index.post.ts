export default defineEventHandler(async (event) => {
    const body = await readBody(event)
    const { numero } = body

    if (!numero) {
        throw createError({ statusCode: 400, message: 'El número de mesa es requerido' })
    }

    try {
        const nuevaMesa = await prisma.mesa.create({
            data: {
                numero: parseInt(numero),
                // Asegúrate de agregar otros campos requeridos por tu esquema si existen, ej: activa: true
            }
        })
        return nuevaMesa
    } catch (err: any) {
        throw createError({
            statusCode: 500,
            message: 'Error al intentar dar de alta la nueva mesa.'
        })
    }
})