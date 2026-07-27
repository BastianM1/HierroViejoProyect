export default defineEventHandler(async () => {
    return await prisma.usuario.findMany({
        orderBy: { nombre: 'asc' },
        select: {
            id: true,
            email: true,
            nombre: true,
            activo: true,
            rol: true
        }
    })
})