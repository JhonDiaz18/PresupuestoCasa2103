// Tipos de la base de datos.
// Escritos a mano a partir de supabase/schema.sql con el mismo formato que genera
// `npx supabase gen types typescript --project-id <id> > src/types/database.ts`.
// Cuando tengas el proyecto de Supabase creado, puedes regenerarlos con ese comando.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      hogares: {
        Row: {
          id: string;
          nombre: string;
          creado_en: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          creado_en?: string;
        };
        Update: {
          id?: string;
          nombre?: string;
          creado_en?: string;
        };
        Relationships: [];
      };
      miembros: {
        Row: {
          id: string;
          hogar_id: string;
          user_id: string | null;
          nombre: string;
          email: string;
        };
        Insert: {
          id?: string;
          hogar_id: string;
          user_id?: string | null;
          nombre: string;
          email: string;
        };
        Update: {
          id?: string;
          hogar_id?: string;
          user_id?: string | null;
          nombre?: string;
          email?: string;
        };
        Relationships: [
          {
            foreignKeyName: "miembros_hogar_id_fkey";
            columns: ["hogar_id"];
            isOneToOne: false;
            referencedRelation: "hogares";
            referencedColumns: ["id"];
          },
        ];
      };
      categorias: {
        Row: {
          id: string;
          hogar_id: string;
          nombre: string;
          color: string;
          activa: boolean;
        };
        Insert: {
          id?: string;
          hogar_id?: string;
          nombre: string;
          color?: string;
          activa?: boolean;
        };
        Update: {
          id?: string;
          hogar_id?: string;
          nombre?: string;
          color?: string;
          activa?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "categorias_hogar_id_fkey";
            columns: ["hogar_id"];
            isOneToOne: false;
            referencedRelation: "hogares";
            referencedColumns: ["id"];
          },
        ];
      };
      gastos_recurrentes: {
        Row: {
          id: string;
          hogar_id: string;
          descripcion: string;
          categoria_id: string;
          valor_estimado: number;
          pagado_por_habitual: string | null;
          porcentaje_pagador: number;
          dia_vencimiento: number | null;
          desde: string;
          activo: boolean;
          creado_en: string;
        };
        Insert: {
          id?: string;
          hogar_id?: string;
          descripcion: string;
          categoria_id: string;
          valor_estimado: number;
          pagado_por_habitual?: string | null;
          porcentaje_pagador?: number;
          dia_vencimiento?: number | null;
          desde?: string;
          activo?: boolean;
          creado_en?: string;
        };
        Update: {
          id?: string;
          hogar_id?: string;
          descripcion?: string;
          categoria_id?: string;
          valor_estimado?: number;
          pagado_por_habitual?: string | null;
          porcentaje_pagador?: number;
          dia_vencimiento?: number | null;
          desde?: string;
          activo?: boolean;
          creado_en?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gastos_recurrentes_categoria_id_fkey";
            columns: ["categoria_id"];
            isOneToOne: false;
            referencedRelation: "categorias";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gastos_recurrentes_hogar_id_fkey";
            columns: ["hogar_id"];
            isOneToOne: false;
            referencedRelation: "hogares";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gastos_recurrentes_pagado_por_habitual_fkey";
            columns: ["pagado_por_habitual"];
            isOneToOne: false;
            referencedRelation: "miembros";
            referencedColumns: ["id"];
          },
        ];
      };
      movimientos: {
        Row: {
          id: string;
          hogar_id: string;
          tipo: Database["public"]["Enums"]["tipo_movimiento"];
          estado: Database["public"]["Enums"]["estado_movimiento"];
          fecha: string;
          periodo: string | null;
          descripcion: string;
          categoria_id: string | null;
          valor: number;
          pagado_por: string | null;
          porcentaje_pagador: number;
          recurrente_id: string | null;
          prestamo_id: string | null;
          notas: string | null;
          creado_por: string | null;
          creado_en: string;
        };
        Insert: {
          id?: string;
          hogar_id?: string;
          tipo: Database["public"]["Enums"]["tipo_movimiento"];
          estado?: Database["public"]["Enums"]["estado_movimiento"];
          fecha?: string;
          descripcion: string;
          categoria_id?: string | null;
          valor: number;
          pagado_por?: string | null;
          porcentaje_pagador?: number;
          recurrente_id?: string | null;
          prestamo_id?: string | null;
          notas?: string | null;
          creado_por?: string | null;
          creado_en?: string;
        };
        Update: {
          id?: string;
          hogar_id?: string;
          tipo?: Database["public"]["Enums"]["tipo_movimiento"];
          estado?: Database["public"]["Enums"]["estado_movimiento"];
          fecha?: string;
          descripcion?: string;
          categoria_id?: string | null;
          valor?: number;
          pagado_por?: string | null;
          porcentaje_pagador?: number;
          recurrente_id?: string | null;
          prestamo_id?: string | null;
          notas?: string | null;
          creado_por?: string | null;
          creado_en?: string;
        };
        Relationships: [
          {
            foreignKeyName: "movimientos_categoria_id_fkey";
            columns: ["categoria_id"];
            isOneToOne: false;
            referencedRelation: "categorias";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "movimientos_creado_por_fkey";
            columns: ["creado_por"];
            isOneToOne: false;
            referencedRelation: "miembros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "movimientos_prestamo_id_fkey";
            columns: ["prestamo_id"];
            isOneToOne: false;
            referencedRelation: "movimientos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "movimientos_hogar_id_fkey";
            columns: ["hogar_id"];
            isOneToOne: false;
            referencedRelation: "hogares";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "movimientos_pagado_por_fkey";
            columns: ["pagado_por"];
            isOneToOne: false;
            referencedRelation: "miembros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "movimientos_recurrente_id_fkey";
            columns: ["recurrente_id"];
            isOneToOne: false;
            referencedRelation: "gastos_recurrentes";
            referencedColumns: ["id"];
          },
        ];
      };
      presupuestos: {
        Row: {
          id: string;
          hogar_id: string;
          periodo: string;
          categoria_id: string;
          valor: number;
        };
        Insert: {
          id?: string;
          hogar_id?: string;
          periodo: string;
          categoria_id: string;
          valor: number;
        };
        Update: {
          id?: string;
          hogar_id?: string;
          periodo?: string;
          categoria_id?: string;
          valor?: number;
        };
        Relationships: [
          {
            foreignKeyName: "presupuestos_categoria_id_fkey";
            columns: ["categoria_id"];
            isOneToOne: false;
            referencedRelation: "categorias";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "presupuestos_hogar_id_fkey";
            columns: ["hogar_id"];
            isOneToOne: false;
            referencedRelation: "hogares";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      copiar_presupuesto: {
        Args: { p_desde: string; p_hasta: string };
        Returns: number;
      };
      generar_recurrentes: {
        Args: { p_periodo: string };
        Returns: number;
      };
      mi_hogar: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      mi_miembro: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      presupuesto_vs_real: {
        Args: { p_periodo: string };
        Returns: {
          categoria_id: string;
          categoria: string;
          color: string;
          presupuesto: number;
          gastado: number;
          pendiente: number;
          diferencia: number;
          porcentaje_usado: number | null;
        }[];
      };
      resumen_mes: {
        Args: { p_periodo: string };
        Returns: {
          miembro_id: string;
          nombre: string;
          pagado_gastos: number;
          parte_gastos: number;
          saldo_anterior: number;
          saldo_mes: number;
          saldo_acumulado: number;
        }[];
      };
    };
    Enums: {
      estado_movimiento: "pendiente" | "confirmado" | "omitido";
      tipo_movimiento: "gasto" | "prestamo" | "abono";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
export type Enums<T extends keyof PublicSchema["Enums"]> =
  PublicSchema["Enums"][T];
