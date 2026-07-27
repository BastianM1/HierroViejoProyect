export default defineEventHandler(async (event) => {
    const id = Number(getRouterParam(event, 'id'))

    return await prisma.producto.findUnique({
        where: { id },
        include: {
            categoria: true,
            ingredientes: {
                include: {
                    materiaPrima: true
                }
            }
        }
    })
})