import React from "react";
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragOverlay,
    defaultDropAnimationSideEffects,
} from "@dnd-kit/core";
import type { DragEndEvent, DragStartEvent, DragOverEvent, DropAnimation } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { TreeNode as TreeNodeType } from "../types/tree";
import { TreeNode } from "./TreeNode";
import { useTreeData } from "../hooks/useTreeData";

interface TreeViewProps {
    initialData: TreeNodeType[];
}

const flattenTree = (nodes: TreeNodeType[]): string[] => {
    const ids: string[] = [];
    const traverse = (nodeList: TreeNodeType[]) => {
        nodeList.forEach((node) => {
            ids.push(node.id);
            if (node.isExpanded && node.children.length > 0) {
                traverse(node.children);
            }
        });
    };
    traverse(nodes);
    return ids;
};

export const TreeView: React.FC<TreeViewProps> = ({ initialData }) => {
    const [activeId, setActiveId] = React.useState<string | null>(null);
    const [overId, setOverId] = React.useState<string | null>(null);

    const { treeData, toggleNode, addNode, editNode, deleteNode, loadChildren, moveNode, isLoading } = useTreeData(initialData);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragStart = (event: DragStartEvent) => {
        setActiveId(event.active.id as string);
    };

    const handleDragOver = (event: DragOverEvent) => {
        setOverId(event.over?.id as string | null);
    };

    const handleDragCancel = () => {
        setActiveId(null);
        setOverId(null);
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        setActiveId(null);
        setOverId(null);

        if (!over || active.id === over.id) {
            return;
        }

        const activeId = active.id as string;
        const overId = over.id as string;

        // Helper to find node by ID
        const findNodeById = (nodes: TreeNodeType[], id: string): TreeNodeType | null => {
            for (const node of nodes) {
                if (node.id === id) return node;
                const found = findNodeById(node.children, id);
                if (found) return found;
            }
            return null;
        };

        // Helper to check if a node is a descendant
        const isDescendant = (parentId: string, childId: string): boolean => {
            const parent = findNodeById(treeData, parentId);
            if (!parent) return false;

            const checkChildren = (nodes: TreeNodeType[]): boolean => {
                for (const node of nodes) {
                    if (node.id === childId) return true;
                    if (checkChildren(node.children)) return true;
                }
                return false;
            };

            return checkChildren(parent.children);
        };

        // Prevent moving parent into its own descendant
        if (isDescendant(activeId, overId)) {
            return;
        }

        // Helper to find node with its parent and index
        const findNodeWithParent = (
            nodes: TreeNodeType[],
            targetId: string,
            parent: string | null = null
        ): { node: TreeNodeType; parent: string | null; index: number } | null => {
            for (let i = 0; i < nodes.length; i++) {
                if (nodes[i].id === targetId) {
                    return { node: nodes[i], parent, index: i };
                }
                const found = findNodeWithParent(nodes[i].children, targetId, nodes[i].id);
                if (found) return found;
            }
            return null;
        };

        const activeInfo = findNodeWithParent(treeData, activeId);
        const overInfo = findNodeWithParent(treeData, overId);

        if (!activeInfo || !overInfo) return;

        // Always move to be a sibling of the target node (at the same level as target)
        // This allows moving from inner to outer and vice versa
        if (activeInfo.parent === overInfo.parent) {
            // Same parent - reorder within siblings
            moveNode(activeId, overInfo.parent, overInfo.index);
        } else {
            // Different parent - make it a sibling of the over node at the same level
            // This enables moving from deep to shallow (inner to outer)
            moveNode(activeId, overInfo.parent, overInfo.index);
        }
    };

    const visibleNodeIds = flattenTree(treeData);

    // Helper to find node by ID for drag overlay
    const findNodeById = (nodes: TreeNodeType[], id: string): TreeNodeType | null => {
        for (const node of nodes) {
            if (node.id === id) return node;
            const found = findNodeById(node.children, id);
            if (found) return found;
        }
        return null;
    };

    const activeNode = activeId ? findNodeById(treeData, activeId) : null;

    const dropAnimation: DropAnimation = {
        sideEffects: defaultDropAnimationSideEffects({
            styles: {
                active: {
                    opacity: "0.5",
                },
            },
        }),
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}
        >
            <SortableContext items={visibleNodeIds} strategy={verticalListSortingStrategy}>
                <div className='bg-white rounded-lg shadow-sm border border-gray-200 p-4'>
                    {treeData.length === 0 ? (
                        <div className='text-center text-gray-500 py-8'>No nodes available. Add a root node to get started.</div>
                    ) : (
                        treeData.map((node) => (
                            <TreeNode
                                key={node.id}
                                node={node}
                                onToggle={toggleNode}
                                onAdd={addNode}
                                onEdit={editNode}
                                onDelete={deleteNode}
                                onLoadChildren={loadChildren}
                                isLoading={isLoading(node.id)}
                                depth={0}
                                isOver={overId === node.id}
                                overId={overId}
                            />
                        ))
                    )}
                </div>
            </SortableContext>
            <DragOverlay dropAnimation={dropAnimation}>
                {activeNode ? (
                    <div className='bg-white rounded-lg shadow-xl border-2 border-blue-500 p-3 opacity-95'>
                        <span className='font-medium text-gray-700'>📦 {activeNode.name}</span>
                    </div>
                ) : null}
            </DragOverlay>
        </DndContext>
    );
};
