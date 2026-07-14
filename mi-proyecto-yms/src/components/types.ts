// src/types.ts
export interface MovimientoCaseta {
    id?: number;
    tipo: 'ENTRADA' | 'SALIDA';
    color: string;
    icono: string;
}