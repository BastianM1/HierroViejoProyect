export interface MateriaPrima {
    id: number
    nombre: string
    categoria: string
    unidadMedida: string
    cantidadDisponible: number
    stockMinimo: number
    fechaIngreso: Date
    fechaVencimiento: Date | null
    activo: boolean
}