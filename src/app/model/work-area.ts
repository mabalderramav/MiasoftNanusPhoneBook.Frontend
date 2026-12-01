/** Work area returned by `GET /api/v1/work-areas` (WorkAreaDto). */
export interface WorkArea {
  id: string;
  code: string;
  name: string;
  description: string | null;
}

/** Body for `POST` / `PUT /api/v1/work-areas` (CreateUpdateWorkAreaDto). */
export type WorkAreaRequest = Omit<WorkArea, 'id'>;

/** Suggested work-area codes and names (free text is still allowed). */
export const WORK_AREA_SUGGESTIONS: { code: string; name: string }[] = [
  { code: 'RRHH', name: 'Recursos Humanos' },
  { code: 'FINANZAS', name: 'Finanzas globales' },
  { code: 'TECNOLOGIA', name: 'Tecnologia - CTO' },
  { code: 'GERENCIA', name: 'Gerencia - CEO' },
  { code: 'OPERACIONES', name: 'Operaciones Generales' },
];
