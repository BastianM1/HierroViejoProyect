import { prisma } from '~~/server/utils/prisma'

export default defineEventHandler(async (event) => {
    // Obtenemos la sesión completa
    const session = await getUserSession(event)
    
    // Le decimos a TypeScript exactamente qué propiedades tiene tu usuario de base de datos
    const user = session.user as { id: number; rol: string; nombre: string } | undefined

    const where = user?.rol === 'Garzon'
        ? { estado: { not: 'cerrado' }, usuarioId: Number(user?.id) }
        : { estado: { not: 'cerrado' } }

    return await prisma.pedido.findMany({
        where,
        orderBy: { fecha: 'asc' },
        include: {
            mesa: true,
            usuario: { select: { nombre: true } },
            detalles: {
                include: { 
                    producto: {
                        include: {
                            categoria: true
                        }
                    }
                }
            }
        }
    })
})