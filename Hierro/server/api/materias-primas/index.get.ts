export default defineEventHandler(async () => {
    return await prisma.materiaPrima.findMany({
        orderBy: { nombre: 'asc' }
    })
})