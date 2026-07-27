export default defineEventHandler(async () => {
    return await prisma.mesa.findMany({
        orderBy: { numero: 'asc' },
        where: { activo: true }
    })
})