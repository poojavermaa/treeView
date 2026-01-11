import React from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent } from "@dnd-kit/core";
import {
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import type { TreeNode as TreeNodeType } from '../types/tree';
import { TreeNode } from './TreeNode';
import { useTreeData } from '../hooks/useTreeData';

interface TreeViewProps {
    initialData: TreeNodeType[];
}

const flattenTree = (nodes: TreeNodeType[]): string[] => {
    const ids: string[] = [];
    const traverse = (nodeList: TreeNodeType[]) => {
        nodeList.forEach(node => {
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
    const {
        treeData,
        toggleNode,
        addNode,
        editNode,
        deleteNode,
        loadChildren,
        moveNode,
        isLoading,
    } = useTreeData(initialData);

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

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (!over || active.id === over.id) {
            return;
        }

        const activeId = active.id as string;
        const overId = over.id as string;

        const findNodeParent = (
            nodes: TreeNodeType[],
            targetId: string,
            parent: string | null = null
        ): { parent: string | null; index: number } | null => {
            for (let i = 0; i < nodes.length; i++) {
                if (nodes[i].id === targetId) {
                    return { parent, index: i };
                }
                const found = findNodeParent(nodes[i].children, targetId, nodes[i].id);
                if (found) return found;
            }
            return null;
        };

        const overLocation = findNodeParent(treeData, overId);
        if (overLocation) {
            moveNode(activeId, overLocation.parent, overLocation.index);
        }
    };

    const visibleNodeIds = flattenTree(treeData);

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
            <SortableContext items={visibleNodeIds} strategy={verticalListSortingStrategy}>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                    {treeData.length === 0 ? (
                        <div className="text-center text-gray-500 py-8">
                            No nodes available. Add a root node to get started.
                        </div>
                    ) : (
                        treeData.map(node => (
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
                            />
                        ))
                    )}
                </div>
            </SortableContext>
        </DndContext>
    );
};
