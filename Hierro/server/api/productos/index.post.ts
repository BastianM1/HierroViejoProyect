export default defineEventHandler(async (event) => {
    const { nombre, descripcion, precio, categoriaId } = await readBody(event)

    if (!nombre || !precio || !categoriaId) {
        throw createError({ statusCode: 400, message: 'Nombre, precio y categoría son obligatorios' })
    }

    const producto = await prisma.producto.create({
        data: {
            nombre,
            descripcion,
            precio: Number(precio),
            categoriaId: Number(categoriaId),
            activo: true
        }
    })

    return { ok: true, producto }
})