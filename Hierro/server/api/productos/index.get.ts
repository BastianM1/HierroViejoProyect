export default defineEventHandler(async () => {
    return await prisma.producto.findMany({
        orderBy: { nombre: 'asc' },
        include: {
            categoria: true
        }
    })
})