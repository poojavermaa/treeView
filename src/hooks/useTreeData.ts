import { useState, useCallback } from "react";
import type { TreeNode } from "../types/tree";

const generateId = () => Math.random().toString(36).substring(2, 11);

const findNode = (nodes: TreeNode[], nodeId: string): TreeNode | null => {
    for (const node of nodes) {
        if (node.id === nodeId) return node;
        const found = findNode(node.children, nodeId);
        if (found) return found;
    }
    return null;
};

const removeNode = (nodes: TreeNode[], nodeId: string): TreeNode[] => {
    return nodes
        .filter((node) => node.id !== nodeId)
        .map((node) => ({
            ...node,
            children: removeNode(node.children, nodeId),
        }));
};

const updateNode = (nodes: TreeNode[], nodeId: string, updates: Partial<TreeNode>): TreeNode[] => {
    return nodes.map((node) => {
        if (node.id === nodeId) {
            return { ...node, ...updates };
        }
        return {
            ...node,
            children: updateNode(node.children, nodeId, updates),
        };
    });
};

const addChildNode = (nodes: TreeNode[], parentId: string, newNode: TreeNode): TreeNode[] => {
    return nodes.map((node) => {
        if (node.id === parentId) {
            return {
                ...node,
                children: [...node.children, newNode],
                hasLazyChildren: false,
            };
        }
        return {
            ...node,
            children: addChildNode(node.children, parentId, newNode),
        };
    });
};

const calculateLevel = (nodes: TreeNode[], nodeId: string, currentLevel = 0): number => {
    for (const node of nodes) {
        if (node.id === nodeId) return currentLevel;
        const found = calculateLevel(node.children, nodeId, currentLevel + 1);
        if (found !== -1) return found;
    }
    return -1;
};

export const useTreeData = (initialData: TreeNode[]) => {
    const [treeData, setTreeData] = useState<TreeNode[]>(initialData);
    const [loadingNodes, setLoadingNodes] = useState<Set<string>>(new Set());

    const toggleNode = useCallback((nodeId: string) => {
        setTreeData((prev) => updateNode(prev, nodeId, { isExpanded: !findNode(prev, nodeId)?.isExpanded }));
    }, []);

    const addNode = useCallback(
        (parentId: string, name: string) => {
            const parent = findNode(treeData, parentId);
            if (!parent) return;

            const newNode: TreeNode = {
                id: generateId(),
                name,
                children: [],
                isExpanded: false,
                hasLazyChildren: false,
                parentId,
                level: parent.level + 1,
            };

            setTreeData((prev) => addChildNode(prev, parentId, newNode));
        },
        [treeData]
    );

    const editNode = useCallback((nodeId: string, name: string) => {
        setTreeData((prev) => updateNode(prev, nodeId, { name }));
    }, []);

    const deleteNode = useCallback((nodeId: string) => {
        setTreeData((prev) => removeNode(prev, nodeId));
    }, []);

    const loadChildren = useCallback(
        async (nodeId: string) => {
            const node = findNode(treeData, nodeId);
            if (!node || !node.hasLazyChildren || loadingNodes.has(nodeId)) return;

            setLoadingNodes((prev) => new Set(prev).add(nodeId));

            await new Promise((resolve) => setTimeout(resolve, 1000));

            const mockChildren: TreeNode[] = Array.from({ length: Math.floor(Math.random() * 3) + 2 }, (_, i) => ({
                id: generateId(),
                name: `Child ${i + 1}`,
                children: [],
                isExpanded: false,
                hasLazyChildren: Math.random() > 0.5,
                parentId: nodeId,
                level: node.level + 1,
            }));

            setTreeData((prev) =>
                updateNode(prev, nodeId, {
                    children: mockChildren,
                    hasLazyChildren: false,
                })
            );

            setLoadingNodes((prev) => {
                const newSet = new Set(prev);
                newSet.delete(nodeId);
                return newSet;
            });
        },
        [treeData, loadingNodes]
    );

    const moveNode = useCallback(
        (nodeId: string, newParentId: string | null, newIndex: number) => {
            const node = findNode(treeData, nodeId);
            if (!node) return;

            setTreeData((prev) => {
                // Remove node from current position
                let updated = removeNode(prev, nodeId);

                // Recursively update levels for node and its children
                const updateLevels = (n: TreeNode, newLevel: number): TreeNode => {
                    return {
                        ...n,
                        level: newLevel,
                        children: n.children.map((child) => updateLevels(child, newLevel + 1)),
                    };
                };

                if (newParentId === null) {
                    // Moving to root level
                    const updatedNode = updateLevels({ ...node, parentId: null }, 0);
                    updated.splice(newIndex, 0, updatedNode);
                } else {
                    // Moving to a specific parent at a specific index
                    const newParent = findNode(updated, newParentId);
                    if (!newParent) return prev;

                    const updatedNode = updateLevels({ ...node, parentId: newParentId }, newParent.level + 1);

                    // Insert at specific index in parent's children
                    const insertAtIndex = (nodes: TreeNode[]): TreeNode[] => {
                        return nodes.map((n) => {
                            if (n.id === newParentId) {
                                const newChildren = [...n.children];
                                newChildren.splice(newIndex, 0, updatedNode);
                                return { ...n, children: newChildren };
                            }
                            return { ...n, children: insertAtIndex(n.children) };
                        });
                    };

                    updated = insertAtIndex(updated);
                }

                return updated;
            });
        },
        [treeData]
    );

    return {
        treeData,
        toggleNode,
        addNode,
        editNode,
        deleteNode,
        loadChildren,
        moveNode,
        isLoading: (nodeId: string) => loadingNodes.has(nodeId),
    };
};
