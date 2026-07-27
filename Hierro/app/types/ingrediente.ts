import type { MateriaPrima } from './materiaPrima'

export interface Ingrediente {
    id: number
    cantidad: number
    unidadMedida: string
    productoId: number
    materiaPrimaId: number
    materiaPrima: MateriaPrima
}