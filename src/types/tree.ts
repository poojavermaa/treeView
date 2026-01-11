export interface TreeNode {
  id: string;
  name: string;
  children: TreeNode[];
  isExpanded: boolean;
  hasLazyChildren: boolean;
  parentId: string | null;
  level: number;
}

export type NodeOperation =
  | { type: 'add'; parentId: string; name: string }
  | { type: 'delete'; nodeId: string }
  | { type: 'edit'; nodeId: string; name: string }
  | { type: 'toggle'; nodeId: string }
  | { type: 'move'; nodeId: string; newParentId: string | null; newIndex: number }
  | { type: 'loadChildren'; nodeId: string; children: TreeNode[] };
