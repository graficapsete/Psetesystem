export interface KanbanCardData {
  id: string;
  columnId: string;
  position: number;
  title: string;
  subtitle?: string;
  badges?: string[];
}

export interface KanbanColumnData {
  id: string;
  nome: string;
  cor?: string | null;
  wipLimit?: number | null;
}
