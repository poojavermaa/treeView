import React, { useState, useRef, useEffect } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { ChevronRight, ChevronDown, Plus, Edit2, Trash2, Loader2, GripVertical } from "lucide-react";
import type { TreeNode as TreeNodeType } from "../types/tree";

interface TreeNodeProps {
    node: TreeNodeType;
    onToggle: (nodeId: string) => void;
    onAdd: (parentId: string, name: string) => void;
    onEdit: (nodeId: string, name: string) => void;
    onDelete: (nodeId: string) => void;
    onLoadChildren: (nodeId: string) => void;
    isLoading: boolean;
    depth: number;
    isOver?: boolean;
    overId?: string | null;
}

const getNodeColor = (depth: number): string => {
    const colors = ["bg-blue-500", "bg-green-500", "bg-lime-500", "bg-emerald-500", "bg-teal-500"];
    return colors[depth % colors.length];
};

const getDepthLevel = (depth: number): string => {
    return String.fromCharCode(65 + depth); // 65 is 'A' in ASCII
};

export const TreeNode: React.FC<TreeNodeProps> = ({
    node,
    onToggle,
    onAdd,
    onEdit,
    onDelete,
    onLoadChildren,
    isLoading,
    depth,
    isOver = false,
    overId = null,
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState(node.name);
    const [isAddingChild, setIsAddingChild] = useState(false);
    const [newChildName, setNewChildName] = useState("");
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const addInputRef = useRef<HTMLInputElement>(null);

    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: node.id });

    // For tree structures, we disable transforms to prevent UI shake
    // The DragOverlay handles the visual feedback
    const style = {
        transition,
        opacity: isDragging ? 0 : 1,
        height: isDragging ? 0 : undefined,
        overflow: isDragging ? ("hidden" as const) : undefined,
        padding: isDragging ? 0 : undefined,
        margin: isDragging ? 0 : undefined,
    };

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [isEditing]);

    useEffect(() => {
        if (isAddingChild && addInputRef.current) {
            addInputRef.current.focus();
        }
    }, [isAddingChild]);

    const handleToggle = async () => {
        if (node.hasLazyChildren && !node.isExpanded) {
            await onLoadChildren(node.id);
        }
        onToggle(node.id);
    };

    const handleEditSubmit = () => {
        if (editValue.trim() && editValue !== node.name) {
            onEdit(node.id, editValue.trim());
        }
        setIsEditing(false);
    };

    const handleAddChild = () => {
        if (newChildName.trim()) {
            onAdd(node.id, newChildName.trim());
            setNewChildName("");
            setIsAddingChild(false);
            if (!node.isExpanded) {
                onToggle(node.id);
            }
        }
    };

    const handleDelete = () => {
        setShowDeleteConfirm(false);
        onDelete(node.id);
    };

    const handleDoubleClick = () => {
        setIsEditing(true);
    };

    const hasChildren = node.children.length > 0 || node.hasLazyChildren;

    return (
        <div ref={setNodeRef} style={style}>
            <div
                className={`flex items-center gap-2 py-2 px-3 rounded-lg transition-all group ${
                    isOver ? "bg-blue-50 border-2 border-blue-400 shadow-sm" : "hover:bg-gray-50 border-2 border-transparent"
                }`}
                style={{ marginLeft: `${depth * 24}px` }}
            >
                <button
                    {...attributes}
                    {...listeners}
                    className='cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 transition-colors'
                >
                    <GripVertical className='w-4 h-4' />
                </button>

                {hasChildren ? (
                    <button onClick={handleToggle} className='flex-shrink-0 p-1 hover:bg-gray-200 rounded transition-colors' disabled={isLoading}>
                        {isLoading ? (
                            <Loader2 className='w-4 h-4 animate-spin text-gray-500' />
                        ) : node.isExpanded ? (
                            <ChevronDown className='w-4 h-4 text-gray-600' />
                        ) : (
                            <ChevronRight className='w-4 h-4 text-gray-600' />
                        )}
                    </button>
                ) : (
                    <div className='w-6' />
                )}

                <div
                    className={`w-8 h-8 rounded-full ${getNodeColor(
                        depth
                    )} flex items-center justify-center text-white font-semibold text-sm flex-shrink-0`}
                >
                    {getDepthLevel(depth)}
                </div>

                {isEditing ? (
                    <input
                        ref={inputRef}
                        type='text'
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={handleEditSubmit}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") handleEditSubmit();
                            if (e.key === "Escape") setIsEditing(false);
                        }}
                        className='flex-1 px-2 py-1 border border-blue-500 rounded focus:outline-none focus:ring-2 focus:ring-blue-500'
                    />
                ) : (
                    <span className='flex-1 font-medium text-gray-600 select-none' onDoubleClick={handleDoubleClick}>
                        Level - {node.name}
                    </span>
                )}

                <div className='flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity'>
                    <button
                        onClick={() => setIsAddingChild(true)}
                        className='p-1.5 hover:bg-green-100 rounded transition-colors'
                        title='Add child node'
                    >
                        <Plus className='w-4 h-4 text-green-600' />
                    </button>

                    <button onClick={() => setIsEditing(true)} className='p-1.5 hover:bg-blue-100 rounded transition-colors' title='Edit node'>
                        <Edit2 className='w-4 h-4 text-blue-600' />
                    </button>

                    <button
                        onClick={() => setShowDeleteConfirm(true)}
                        className='p-1.5 hover:bg-red-100 rounded transition-colors'
                        title='Delete node'
                    >
                        <Trash2 className='w-4 h-4 text-red-600' />
                    </button>
                </div>
            </div>

            {isAddingChild && (
                <div className='flex items-center gap-2 py-2 px-3 ml-6' style={{ marginLeft: `${(depth + 1) * 24}px` }}>
                    <div className='w-6' />
                    <input
                        ref={addInputRef}
                        type='text'
                        value={newChildName}
                        onChange={(e) => setNewChildName(e.target.value)}
                        onBlur={() => {
                            if (!newChildName.trim()) setIsAddingChild(false);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") handleAddChild();
                            if (e.key === "Escape") {
                                setIsAddingChild(false);
                                setNewChildName("");
                            }
                        }}
                        placeholder='Enter node name...'
                        className='flex-1 px-3 py-2 border border-green-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500'
                    />
                    <button
                        onClick={handleAddChild}
                        className='px-3 py-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm font-medium'
                    >
                        Add
                    </button>
                    <button
                        onClick={() => {
                            setIsAddingChild(false);
                            setNewChildName("");
                        }}
                        className='px-3 py-1.5 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors text-sm font-medium'
                    >
                        Cancel
                    </button>
                </div>
            )}

            {showDeleteConfirm && (
                <div className='fixed inset-0 bg-black/50 bg-opacity-50 flex items-center justify-center z-50'>
                    <div className='bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl'>
                        <h3 className='text-lg font-semibold text-gray-900 mb-2'>Delete Node</h3>
                        <p className='text-gray-600 mb-4'>Are you sure you want to delete "{node.name}"? This will also delete all child nodes.</p>
                        <div className='flex gap-3 justify-end'>
                            <button
                                onClick={() => setShowDeleteConfirm(false)}
                                className='px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium'
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDelete}
                                className='px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-medium'
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {node.isExpanded && node.children.length > 0 && (
                <div className='relative'>
                    <div className='absolute left-0 top-0 bottom-0 w-px bg-gray-300' style={{ marginLeft: `${(depth + 1) * 24 + 12}px` }} />
                    {node.children.map((child) => (
                        <TreeNode
                            key={child.id}
                            node={child}
                            onToggle={onToggle}
                            onAdd={onAdd}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            onLoadChildren={onLoadChildren}
                            isLoading={false}
                            depth={depth + 1}
                            isOver={overId === child.id}
                            overId={overId}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};
